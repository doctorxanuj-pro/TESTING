import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  User, 
  Edit3, 
  Camera, 
  Save, 
  X, 
  Award, 
  TrendingUp, 
  Calendar,
  GraduationCap,
  Target,
  AlertCircle,
  CheckCircle
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface UserProfile {
  id: number;
  telegram_id: number;
  name: string;
  class?: string;
  exam?: string;
  photo_url?: string;
  xp: number;
  level: number;
  name_changed_at?: string;
  created_at: string;
}

const Profile = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [editData, setEditData] = useState({
    name: '',
    class: '',
    exam: ''
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { toast } = useToast();
  const [setupMode, setSetupMode] = useState(false);

  useEffect(() => {
    setSetupMode((searchParams.get('setup') || '').toLowerCase() === 'true');
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      // First try to get user from Supabase session
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        // Get user profile from Supabase
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single();
        
        if (error) throw error;
        
        if (data) {
          setUser(data);
          setEditData({
            name: data.name || '',
            class: data.class || '',
            exam: data.exam || ''
          });
          setSuccess('Profile loaded successfully');
          return;
        }
      }
      
      // Fallbacks if Supabase session is not available
      const userData = localStorage.getItem('user');
      if (!userData) {
        // Try temp_user created by Login.tsx (after Telegram verification)
        const tempData = localStorage.getItem('temp_user');
        const tgId = Number(searchParams.get('tg_id') || 0);
        const tgName = decodeURIComponent(searchParams.get('tg_name') || '');

        if (tempData || tgId) {
          const temp = tempData ? JSON.parse(tempData) : { telegram_id: tgId, name: tgName };
          const bootstrapUser: UserProfile = {
            id: 0, // not yet persisted
            telegram_id: Number(temp.telegram_id) || tgId || 0,
            name: temp.name || tgName || 'Telegram User',
            class: '',
            exam: '',
            photo_url: '',
            xp: 0,
            level: 1,
            created_at: new Date().toISOString()
          } as any;

          setUser(bootstrapUser);
          setEditData({
            name: bootstrapUser.name || '',
            class: bootstrapUser.class || '',
            exam: bootstrapUser.exam || ''
          });

          // Persist so UI can rehydrate on refresh
          localStorage.setItem('user', JSON.stringify(bootstrapUser));
          setSuccess('Profile ready — please complete your details.');
          return;
        }

        // No session, no local user, no temp — create a minimal guest profile
        const defaultUser = {
          id: 0,
          telegram_id: 0,
          name: 'Guest User',
          class: '',
          exam: '',
          photo_url: '',
          xp: 0,
          level: 1,
          created_at: new Date().toISOString()
        } as any;
        setUser(defaultUser);
        setEditData({ name: defaultUser.name || '', class: '', exam: '' });
        localStorage.setItem('user', JSON.stringify(defaultUser));
        setSuccess('Profile loaded.');
        return;
      }

      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      setEditData({
        name: parsedUser.name || '',
        class: parsedUser.class || '',
        exam: parsedUser.exam || ''
      });
      setSuccess('Profile loaded successfully');
    } catch (err) {
      console.error('Error:', err);
      setError('An error occurred while loading your profile');
      
      // Create a default user on error
      const defaultUser = {
        id: 1,
        telegram_id: 123456789,
        name: 'Guest User',
        class: 'Class 12',
        exam: 'JEE Mains',
        photo_url: '',
        xp: 100,
        level: 1,
        created_at: new Date().toISOString()
      };
      
      setUser(defaultUser);
      setEditData({
        name: defaultUser.name || '',
        class: defaultUser.class || '',
        exam: defaultUser.exam || ''
      });
      
      // Save default user to localStorage
      localStorage.setItem('user', JSON.stringify(defaultUser));
    } finally {
      setLoading(false);
    }
  };

  const canChangeName = () => {
    if (!user?.name_changed_at) return true;
    
    const lastChanged = new Date(user.name_changed_at);
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
    
    return lastChanged < threeMonthsAgo;
  };

  const handleEdit = () => {
    setEditing(true);
    setError('');
    setSuccess('');
  };

  const handleCancel = () => {
    setEditing(false);
    setEditData({
      name: user?.name || '',
      class: user?.class || '',
      exam: user?.exam || ''
    });
    setPhotoFile(null);
    setError('');
    setSuccess('');
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        setError('Photo size must be less than 5MB');
        return;
      }
      setPhotoFile(file);
    }
  };

  const uploadPhoto = async (file: File, userId: number) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}_${Date.now()}.${fileExt}`;
    
    const { data, error } = await supabase.storage
      .from('user-photos')
      .upload(fileName, file);

    if (error) {
      throw error;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('user-photos')
      .getPublicUrl(fileName);
    
    return publicUrl;
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      let photoUrl = user.photo_url;

      // Upload new photo if selected (ignore missing bucket errors gracefully)
      if (photoFile) {
        try {
          setPhotoUploading(true);
          photoUrl = await uploadPhoto(photoFile, user.id || Date.now());
        } catch (e) {
          console.warn('Photo upload error (ignored):', e);
        } finally {
          setPhotoUploading(false);
        }
      }

      const nameChanged = editData.name !== user.name;
      const baseData: any = {
        name: editData.name,
        class: editData.class,
        exam: editData.exam,
        photo_url: photoUrl,
      };
      if (nameChanged) baseData.name_changed_at = new Date().toISOString();

      let finalUser = { ...user, ...baseData } as any;

      // Use secure Netlify function to bypass RLS and ensure insert/update succeeds
      const resp = await fetch('/api/upsert-user', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          id: user.id,
          telegram_id: user.telegram_id,
          name: baseData.name,
          class: baseData.class,
          exam: baseData.exam,
          photo_url: baseData.photo_url,
          level: user.level ?? 1,
          xp: user.xp ?? 0,
        }),
      });
      const json = await resp.json();
      if (!json.ok) {
        throw new Error(json.error || 'upsert_failed');
      }
      finalUser = json.user;

      // Update local state and storage
      setUser(finalUser);
      localStorage.setItem('user', JSON.stringify(finalUser));
      setEditing(false);
      setPhotoFile(null);
      setSuccess('Profile updated successfully!');
      toast({ title: 'Success', description: 'Your profile has been updated successfully!' });

      if (setupMode) {
        setTimeout(() => navigate('/dashboard'), 600);
      }
    } catch (err) {
      console.error('Error updating profile:', err);
      setError('Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
      setPhotoUploading(false);
    }
  };

  const getNextLevelXP = () => {
    if (!user) return 1000;
    return (user.level + 1) * 1000;
  };

  const getCurrentLevelProgress = () => {
    if (!user) return 0;
    const currentLevelXP = user.level * 1000;
    const nextLevelXP = getNextLevelXP();
    const progressXP = user.xp - currentLevelXP;
    const levelXP = nextLevelXP - currentLevelXP;
    return (progressXP / levelXP) * 100;
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load your profile. Please try refreshing the page.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Link to="/dashboard">
          <Button variant="outline" size="sm" className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
        </Link>
      </div>

      {/* Setup dialog */}
      <Dialog open={setupMode} onOpenChange={setSetupMode}>
        <DialogContent className="sm:max-w-xl p-0 overflow-hidden">
          {/* Fancy header */}
          <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white p-6">
            <h2 className="text-2xl font-extrabold tracking-wide">Complete your profile</h2>
            <p className="mt-1 text-white/80 text-sm">Linked with Telegram — confirm your details and continue.</p>
          </div>

          <div className="p-6 space-y-6">
            {/* Avatar + upload */}
            <div className="flex items-center gap-5">
              <div className="relative">
                <Avatar className="h-20 w-20 ring-4 ring-indigo-100">
                  <AvatarImage src={user?.photo_url || ''} alt={user?.name || ''} />
                  <AvatarFallback>{(user?.name || 'U').slice(0,2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <label className="absolute -bottom-2 -right-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full p-2 cursor-pointer shadow-lg">
                  <Camera className="h-4 w-4" />
                  <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                </label>
              </div>

              <div className="flex-1 grid grid-cols-1 gap-4">
                <div>
                  <Label htmlFor="setup-name">Full Name</Label>
                  <Input
                    id="setup-name"
                    value={editData.name}
                    onChange={(e) => setEditData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Your full name"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="setup-class">Class/Grade</Label>
                    <Input
                      id="setup-class"
                      value={editData.class}
                      onChange={(e) => setEditData(prev => ({ ...prev, class: e.target.value }))}
                      placeholder="e.g., 10th, 12th, B.Tech"
                    />
                  </div>
                  <div>
                    <Label htmlFor="setup-exam">Target Exam</Label>
                    <Input
                      id="setup-exam"
                      value={editData.exam}
                      onChange={(e) => setEditData(prev => ({ ...prev, exam: e.target.value }))}
                      placeholder="e.g., JEE, NEET, UPSC"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Telegram readonly */}
            <div>
              <Label>Telegram ID</Label>
              <div className="mt-1 p-3 rounded-md bg-muted text-muted-foreground">
                {user?.telegram_id} (fixed)
              </div>
            </div>

            <div className="text-xs text-muted-foreground">
              - Telegram ID is fixed and cannot be edited. You can change name later, but only once every 3 months.
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-2">
              <Button
                className="bg-indigo-600 hover:bg-indigo-700"
                onClick={handleSave}
                disabled={saving || !editData.name.trim()}
              >
                {saving ? 'Saving...' : 'Continue'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">My Profile</h1>
          <p className="text-muted-foreground">
            Manage your profile information and track your progress
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Card */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Profile Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Photo Section */}
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <Avatar className="h-24 w-24">
                      <AvatarImage src={user.photo_url || ''} alt={user.name} />
                      <AvatarFallback className="text-lg">
                        {user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    {editing && (
                      <label className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-2 cursor-pointer hover:bg-primary/90 transition-colors">
                        <Camera className="h-4 w-4" />
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoChange}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold">{user.name}</h3>
                    <p className="text-muted-foreground">Level {user.level} Student</p>
                    <Badge variant="secondary" className="mt-2">
                      <Award className="h-3 w-3 mr-1" />
                      {user.xp} XP
                    </Badge>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    {editing ? (
                      <Input
                        id="name"
                        value={editData.name}
                        onChange={(e) => setEditData(prev => ({ ...prev, name: e.target.value }))}
                        disabled={!canChangeName()}
                      />
                    ) : (
                      <div className="p-3 bg-muted rounded-md">
                        {user.name}
                        {!canChangeName() && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Name can be changed once every 3 months
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="telegram">Telegram ID</Label>
                    <div className="p-3 bg-muted rounded-md text-muted-foreground">
                      {user.telegram_id} (Cannot be changed)
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="class">Class/Grade</Label>
                    {editing ? (
                      <Input
                        id="class"
                        value={editData.class}
                        onChange={(e) => setEditData(prev => ({ ...prev, class: e.target.value }))}
                        placeholder="e.g., 10th, 12th, B.Tech"
                      />
                    ) : (
                      <div className="p-3 bg-muted rounded-md">
                        {user.class || 'Not specified'}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="exam">Target Exam</Label>
                    {editing ? (
                      <Input
                        id="exam"
                        value={editData.exam}
                        onChange={(e) => setEditData(prev => ({ ...prev, exam: e.target.value }))}
                        placeholder="e.g., JEE, NEET, UPSC"
                      />
                    ) : (
                      <div className="p-3 bg-muted rounded-md">
                        {user.exam || 'Not specified'}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-4">
                  {editing ? (
                    <>
                      <Button
                        onClick={handleSave}
                        disabled={saving || photoUploading}
                        className="flex-1"
                      >
                        {saving ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4 mr-2" />
                            Save Changes
                          </>
                        )}
                      </Button>
                      <Button
                        onClick={handleCancel}
                        variant="outline"
                        disabled={saving}
                      >
                        <X className="h-4 w-4 mr-2" />
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <Button onClick={handleEdit} className="flex-1">
                      <Edit3 className="h-4 w-4 mr-2" />
                      Edit Profile
                    </Button>
                  )}
                </div>

                {/* Messages */}
                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {success && (
                  <Alert>
                    <CheckCircle className="h-4 w-4" />
                    <AlertDescription>{success}</AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Stats Card */}
          <div className="space-y-6">
            {/* Level Progress */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Level Progress
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary">Level {user.level}</div>
                  <div className="text-sm text-muted-foreground">
                    {user.xp} / {getNextLevelXP()} XP
                  </div>
                </div>
                <Progress value={getCurrentLevelProgress()} className="h-2" />
                <div className="text-center text-sm text-muted-foreground">
                  {getNextLevelXP() - user.xp} XP to next level
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="h-5 w-5" />
                  Quick Stats
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Member since</span>
                  <span className="text-sm font-medium">
                    {new Date(user.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Total XP</span>
                  <Badge variant="secondary">{user.xp}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Current Level</span>
                  <Badge variant="outline">{user.level}</Badge>
                </div>
              </CardContent>
            </Card>

            {/* Study Goals */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Study Goals
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {user.exam ? (
                  <div className="text-center">
                    <div className="text-lg font-semibold">{user.exam}</div>
                    <div className="text-sm text-muted-foreground">Target Exam</div>
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground">
                    <Target className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <div className="text-sm">No exam set</div>
                    <div className="text-xs">Edit profile to set your target exam</div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
