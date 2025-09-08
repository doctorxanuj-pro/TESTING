// MongoDB fresh reset + setup for TESTER
// Usage (mongosh):
//   mongosh "mongodb://localhost:27017/TESTER" scripts/mongo_setup_full_reset.js

(function () {
  const now = new Date();

  const dropIfExists = (name) => {
    const names = db.getCollectionNames();
    if (names.includes(name)) {
      db[name].drop();
    }
  };

  const collections = [
    'institutes',
    'subjects',
    'test_papers',
    'quiz_questions',
    'users',
    'user_progress',
    'url_shortener_settings',
    'short_urls',
    'test_uploads'
  ];

  collections.forEach(dropIfExists);

  // Create collections by first insert (Mongo creates lazily)
  db.institutes.insertOne({ _id: new ObjectId(), __seed: true }); db.institutes.deleteMany({ __seed: true });
  db.subjects.insertOne({ _id: new ObjectId(), __seed: true }); db.subjects.deleteMany({ __seed: true });
  db.test_papers.insertOne({ _id: new ObjectId(), __seed: true }); db.test_papers.deleteMany({ __seed: true });
  db.quiz_questions.insertOne({ _id: new ObjectId(), __seed: true }); db.quiz_questions.deleteMany({ __seed: true });
  db.users.insertOne({ _id: new ObjectId(), __seed: true }); db.users.deleteMany({ __seed: true });
  db.user_progress.insertOne({ _id: new ObjectId(), __seed: true }); db.user_progress.deleteMany({ __seed: true });
  db.url_shortener_settings.insertOne({ _id: new ObjectId(), __seed: true }); db.url_shortener_settings.deleteMany({ __seed: true });
  db.short_urls.insertOne({ _id: new ObjectId(), __seed: true }); db.short_urls.deleteMany({ __seed: true });
  db.test_uploads.insertOne({ _id: new ObjectId(), __seed: true }); db.test_uploads.deleteMany({ __seed: true });

  // Indexes (FKs are not enforced in Mongo, so we index references)
  db.institutes.createIndex({ short_name: 1 }, { unique: true });
  db.subjects.createIndex({ institute_id: 1 });
  db.test_papers.createIndexes([
    { key: { subject_id: 1 } },
    { key: { type: 1 } },
    { key: { institute_id: 1 } }
  ]);
  db.quiz_questions.createIndexes([
    { key: { test_paper_id: 1 } },
    { key: { test_paper_id: 1, question_number: 1 } }
  ]);
  db.users.createIndex({ telegram_id: 1 }, { unique: true, sparse: true });
  db.user_progress.createIndex({ user_id: 1, test_paper_id: 1 }, { unique: true });
  db.short_urls.createIndex({ short_code: 1 }, { unique: true });

  // Optional seed data
  const instId = new ObjectId();
  db.institutes.insertOne({
    _id: instId,
    name: 'Physics Wallah',
    short_name: 'PW',
    logo_url: null,
    description: null,
    created_at: now,
    updated_at: now
  });

  const subjId = new ObjectId();
  db.subjects.insertOne({
    _id: subjId,
    name: 'Physics',
    icon: '⚛️',
    test_count: 0,
    institute_id: instId,
    created_at: now,
    updated_at: now
  });

  print('✅ MongoDB setup completed');
})();

