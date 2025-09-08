// Netlify Function: drive-upload
// Uploads a file to Google Drive using a Service Account
// Required env vars:
// - GOOGLE_SERVICE_ACCOUNT_EMAIL
// - GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY (use real newlines, or escaped \n – we normalize)
// - GDRIVE_ROOT_FOLDER_ID (Drive folder ID where uploads should be placed; share this folder with the service account as Editor)

const { google } = require('googleapis');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST,OPTIONS',
};

function b64ToBuffer(base64) {
  return Buffer.from(base64, 'base64');
}

async function ensureFolder(drive, name, parentId) {
  // Try to find existing folder
  const q = `name='${name.replace(/'/g, "\\'")}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const list = await drive.files.list({ q, fields: 'files(id,name)' });
  if (list.data.files && list.data.files[0]) return list.data.files[0].id;
  // Create folder
  const createRes = await drive.files.create({
    requestBody: {
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    },
    fields: 'id',
  });
  return createRes.data.id;
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'method_not_allowed' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const { fileName, mimeType: mimeTypeInput = 'application/octet-stream', contentBase64, sourceUrl, pathSegments = [] } = body;
    if (!fileName || (!contentBase64 && !sourceUrl)) {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'missing_params' }) };
    }

    let mimeType = mimeTypeInput;
    let binaryBuffer;
    if (contentBase64) {
      binaryBuffer = b64ToBuffer(contentBase64);
    } else if (sourceUrl) {
      const resp = await fetch(sourceUrl);
      if (!resp.ok) {
        return { statusCode: 502, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'fetch_failed', status: resp.status }) };
      }
      const arr = await resp.arrayBuffer();
      binaryBuffer = Buffer.from(arr);
      const ct = resp.headers.get('content-type');
      if (ct) mimeType = ct;
    }

    const client_email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    let private_key = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || '';
    const rootFolderId = process.env.GDRIVE_ROOT_FOLDER_ID;

    if (!client_email || !private_key || !rootFolderId) {
      return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'gdrive_not_configured' }) };
    }

    // Normalize private key: handle escaped \n
    private_key = private_key.replace(/\\n/g, '\n');

    const auth = new google.auth.JWT({
      email: client_email,
      key: private_key,
      scopes: ['https://www.googleapis.com/auth/drive'],
    });

    const drive = google.drive({ version: 'v3', auth });

    // Ensure path folders exist under root
    let parentId = rootFolderId;
    const createdPath = [];
    for (const seg of pathSegments) {
      const folderId = await ensureFolder(drive, String(seg), parentId);
      parentId = folderId;
      createdPath.push(seg);
    }

    // Upload file
    const media = { mimeType, body: binaryBuffer };
    const createFile = await drive.files.create({
      requestBody: {
        name: fileName,
        parents: [parentId],
      },
      media,
      fields: 'id, name, mimeType, webViewLink, webContentLink',
    });

    const fileId = createFile.data.id;

    // Make the file public (anyone with link - reader)
    try {
      await drive.permissions.create({
        fileId,
        requestBody: { role: 'reader', type: 'anyone' },
      });
    } catch (permErr) {
      // ignore if permission already exists or fails due to admin policies
      console.warn('drive permission error', permErr?.message);
    }

    // Get links
    const { data: meta } = await drive.files.get({ fileId, fields: 'id, webViewLink, webContentLink' });

    const directDownload = `https://drive.google.com/uc?export=download&id=${fileId}`;

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({
        ok: true,
        id: fileId,
        webViewLink: meta.webViewLink,
        webContentLink: meta.webContentLink,
        directDownload,
        folderPath: createdPath,
      }),
    };
  } catch (e) {
    console.error('drive-upload error', e);
    return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'internal_error', details: String(e?.message || e) }) };
  }
};
