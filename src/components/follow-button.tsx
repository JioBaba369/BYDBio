
'use client';

import { useState, useTransition, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { UserPlus, UserCheck, Loader2 } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { useToast } from '@/hooks/use-toast';
import { useRouter, usePathname } from 'next/navigation';
import { toggleFollowAction } from '@/app/actions/follow';

interface FollowButtonProps {
    targetUserId?: string;
    initialIsFollowing: boolean;
    initialFollowerCount?: number;
    className?: string;
    // Content follow props (temporary compatibility)
    contentId?: string;
    contentType?: string;
    authorId?: string;
    entityTitle?: string;
}

export function FollowButton({ 
    targetUserId, 
    initialIsFollowing, 
    initialFollowerCount = 0, 
    className,
    // Content follow props 
    contentId,
    contentType,
    authorId,
    entityTitle
}: FollowButtonProps) {
    const { user: currentUser } = useAuth();
    const { toast } = useToast();
    const router = useRouter();
    const pathname = usePathname();
    const [isPending, startTransition] = useTransition();

    const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
    const [followerCount, setFollowerCount] = useState(initialFollowerCount);
    
    const handleFollow = useCallback(() => {
        if (!currentUser) {
            toast({ 
                title: 'Authentication required',
                description: 'Please sign in to follow content.',
                variant: 'destructive' 
            });
            router.push('/auth/sign-in');
            return;
        }

        // For content following, check if user is the content author
        if (contentId && authorId && currentUser.uid === authorId) {
            toast({ 
                title: 'Invalid action',
                description: 'You cannot follow your own content.',
                variant: 'destructive' 
            });
            return;
        }

        // For user following, check if user is trying to follow themselves
        if (targetUserId && currentUser.uid === targetUserId) {
            toast({ 
                title: 'Invalid action',
                description: 'You cannot follow yourself.',
                variant: 'destructive' 
            });
            return;
        }

        if (isPending) return;

        // For now, content following just shows a message since we don't have content follow implementation
        if (contentId) {
            toast({ 
                title: 'Feature coming soon',
                description: 'Content following will be available soon.',
                variant: 'default' 
            });
            return;
        }

        startTransition(async () => {
            const wasFollowing = isFollowing;
            const previousFollowerCount = followerCount;
            
            // Optimistic update
            setIsFollowing(!wasFollowing);
            setFollowerCount(prev => prev + (wasFollowing ? -1 : 1));
            
            try {
                const result = await toggleFollowAction(
                    currentUser.uid, 
                    targetUserId, 
                    pathname
                );

                if (!result.success) {
                    // Revert on error
                    setIsFollowing(wasFollowing);
                    setFollowerCount(previousFollowerCount);
                    toast({ 
                        title: 'Error',
                        description: result.error || 'Something went wrong',
                        variant: 'destructive' 
                    });
                } else if (result.newFollowerCount !== undefined) {
                    // Sync with server state
                    setFollowerCount(result.newFollowerCount);
                    toast({
                        title: wasFollowing ? 'Unfollowed' : 'Following',
                        description: wasFollowing ? `You are no longer following this user.` : `You are now following this user.`,
                    });
                }
            } catch (error) {
                // Revert on error
                setIsFollowing(wasFollowing);
                setFollowerCount(previousFollowerCount);
                toast({ 
                    title: 'Error',
                    description: 'A network error occurred. Please try again.',
                    variant: 'destructive' 
                });
            }
        });
    }, [currentUser, targetUserId, isFollowing, followerCount, pathname, isPending, toast, router]);

    const Icon = isFollowing ? UserCheck : UserPlus;

    return (
        <Button 
            onClick={handleFollow} 
            disabled={isPending || !currentUser || currentUser.uid === targetUserId} 
            variant={isFollowing ? 'secondary' : 'default'} 
            className={className}
        >
            {isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
                <Icon className="mr-2 h-4 w-4" />
            )}
            {isFollowing ? 'Following' : 'Follow'}
        </Button>
    );
}
