import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Bell, Send, X, CheckCircle, AlertCircle, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Notification {
    id: string;
    title: string;
    message: string;
    type: 'info' | 'success' | 'warning' | 'error';
    created_at: string;
    read: boolean;
}

interface NotificationSystemProps {
    isOpen: boolean;
    onClose: () => void;
}

export const NotificationSystem = ({ isOpen, onClose }: NotificationSystemProps) => {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [newNotification, setNewNotification] = useState({ title: "", message: "", type: "info" as const });
    const [isAdmin, setIsAdmin] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        // Check if user is admin (you can implement proper auth check)
        const checkAdminStatus = () => {
            // For now, check if user is on admin page or has admin privileges
            const isOnAdminPage = window.location.pathname === '/admin';
            setIsAdmin(isOnAdminPage);
        };

        checkAdminStatus();
        loadNotifications();
    }, []);

    const loadNotifications = () => {
        // Load notifications from localStorage for now
        const saved = localStorage.getItem('notifications');
        if (saved) {
            setNotifications(JSON.parse(saved));
        }
    };

    const saveNotifications = (notifs: Notification[]) => {
        localStorage.setItem('notifications', JSON.stringify(notifs));
        setNotifications(notifs);
    };

    const sendNotification = () => {
        if (!newNotification.title.trim() || !newNotification.message.trim()) {
            toast({
                title: "Error",
                description: "Title and message are required.",
                variant: "destructive",
            });
            return;
        }

        const notification: Notification = {
            id: `notif-${Date.now()}`,
            title: newNotification.title.trim(),
            message: newNotification.message.trim(),
            type: newNotification.type,
            created_at: new Date().toISOString(),
            read: false
        };

        const updatedNotifications = [notification, ...notifications];
        saveNotifications(updatedNotifications);

        setNewNotification({ title: "", message: "", type: "info" });
        toast({
            title: "Success",
            description: "Notification sent to all users!",
        });
    };

    const markAsRead = (id: string) => {
        const updatedNotifications = notifications.map(notif =>
            notif.id === id ? { ...notif, read: true } : notif
        );
        saveNotifications(updatedNotifications);
    };

    const deleteNotification = (id: string) => {
        const updatedNotifications = notifications.filter(notif => notif.id !== id);
        saveNotifications(updatedNotifications);
    };

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'success': return <CheckCircle className="h-4 w-4 text-green-600" />;
            case 'warning': return <AlertCircle className="h-4 w-4 text-yellow-600" />;
            case 'error': return <AlertCircle className="h-4 w-4 text-red-600" />;
            default: return <Info className="h-4 w-4 text-blue-600" />;
        }
    };

    const getTypeBadge = (type: string) => {
        switch (type) {
            case 'success': return <Badge variant="outline" className="text-green-600 border-green-600">Success</Badge>;
            case 'warning': return <Badge variant="outline" className="text-yellow-600 border-yellow-600">Warning</Badge>;
            case 'error': return <Badge variant="outline" className="text-red-600 border-red-600">Error</Badge>;
            default: return <Badge variant="outline" className="text-blue-600 border-blue-600">Info</Badge>;
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <Card className="w-full max-w-4xl max-h-[90vh] overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                    <CardTitle className="flex items-center gap-2">
                        <Bell className="h-5 w-5" />
                        Notification System
                    </CardTitle>
                    <Button variant="ghost" size="sm" onClick={onClose}>
                        <X className="h-4 w-4" />
                    </Button>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Admin Section - Send Notifications */}
                    {isAdmin && (
                        <Card className="border-2 border-dashed border-primary/30">
                            <CardHeader>
                                <CardTitle className="text-lg">Send New Notification</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="notif-title">Title</Label>
                                        <Input
                                            id="notif-title"
                                            value={newNotification.title}
                                            onChange={(e) => setNewNotification(prev => ({ ...prev, title: e.target.value }))}
                                            placeholder="Notification title"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="notif-type">Type</Label>
                                        <select
                                            id="notif-type"
                                            value={newNotification.type}
                                            onChange={(e) => setNewNotification(prev => ({ ...prev, type: e.target.value as any }))}
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                        >
                                            <option value="info">Info</option>
                                            <option value="success">Success</option>
                                            <option value="warning">Warning</option>
                                            <option value="error">Error</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <Label htmlFor="notif-message">Message</Label>
                                    <Textarea
                                        id="notif-message"
                                        value={newNotification.message}
                                        onChange={(e) => setNewNotification(prev => ({ ...prev, message: e.target.value }))}
                                        placeholder="Notification message for all users..."
                                        rows={3}
                                    />
                                </div>
                                <div className="flex justify-end">
                                    <Button onClick={sendNotification} className="flex items-center gap-2">
                                        <Send className="h-4 w-4" />
                                        Send to All Users
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Notifications List */}
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold">All Notifications</h3>
                            <Badge variant="secondary">{notifications.length} total</Badge>
                        </div>

                        {notifications.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
                                <p>No notifications yet.</p>
                                {!isAdmin && <p className="text-sm">Admins can send notifications to all users.</p>}
                            </div>
                        ) : (
                            <div className="space-y-3 max-h-96 overflow-y-auto">
                                {notifications.map((notification) => (
                                    <Card key={notification.id} className={`${!notification.read ? 'border-primary/50 bg-primary/5' : ''}`}>
                                        <CardContent className="p-4">
                                            <div className="flex items-start justify-between gap-4">
                                                <div className="flex items-start gap-3 flex-1">
                                                    {getTypeIcon(notification.type)}
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <h4 className="font-medium">{notification.title}</h4>
                                                            {getTypeBadge(notification.type)}
                                                            {!notification.read && (
                                                                <Badge variant="default" className="text-xs">New</Badge>
                                                            )}
                                                        </div>
                                                        <p className="text-sm text-muted-foreground mb-2">
                                                            {notification.message}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {new Date(notification.created_at).toLocaleString()}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    {!notification.read && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => markAsRead(notification.id)}
                                                        >
                                                            <CheckCircle className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => deleteNotification(notification.id)}
                                                        className="text-destructive hover:text-destructive"
                                                    >
                                                        <X className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};
