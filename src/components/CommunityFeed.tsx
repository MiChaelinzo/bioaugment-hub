import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { motion, AnimatePresence } from 'framer-motion'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { AugmentationIcon } from '@/components/AugmentationIcon'
import { invokeNova } from '@/lib/nova-client'
import { 
  Heart, 
  ChatCircle, 
  ShareNetwork, 
  TrendUp, 
  TrendDown, 
  CheckCircle, 
  Fire,
  FunnelSimple,
  MagnifyingGlass,
  UserCircle,
  Clock,
  ArrowUp,
  Sparkle,
  Robot
} from '@phosphor-icons/react'
import { CommunityPost, CommunityComment, AugmentationType, Augmentation } from '@/lib/types'
import { toast } from 'sonner'

interface CommunityFeedProps {
  currentUsername: string
  userAugmentations?: Augmentation[]
}

export function CommunityFeed({ currentUsername, userAugmentations = [] }: CommunityFeedProps) {
  const [posts, setPosts] = useKV<CommunityPost[]>('community-posts', [])
  const [filter, setFilter] = useState<'all' | 'trending' | 'recent' | 'recommended'>('all')
  const [typeFilter, setTypeFilter] = useState<AugmentationType | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPost, setSelectedPost] = useState<CommunityPost | null>(null)
  const [showCommentDialog, setShowCommentDialog] = useState(false)
  const [newComment, setNewComment] = useState('')
  const [isLoadingAI, setIsLoadingAI] = useState(false)
  const [recommendedPostIds, setRecommendedPostIds] = useState<string[]>([])
  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false)
  const [recommendationReason, setRecommendationReason] = useState<Record<string, string>>({})

  useEffect(() => {
    if ((posts || []).length === 0) {
      generateInitialPosts()
    }
  }, [])

  useEffect(() => {
    if (filter === 'recommended' && userAugmentations.length > 0 && (posts || []).length > 0 && recommendedPostIds.length === 0) {
      generateRecommendations()
    }
  }, [filter, userAugmentations, posts])

  const generateInitialPosts = async () => {
    setIsLoadingAI(true)
    try {
      const promptText = `Generate 12 realistic community posts for a transhumanist augmentation tracking platform. Each post should be from a different user sharing their progress with various augmentations (cybernetic implants, nootropics, genetic enhancements, neural upgrades, etc.). Include diverse usernames, realistic progress updates, metrics showing improvement, and authentic-sounding achievements. Return as JSON with this structure:
{
  "posts": [
    {
      "username": "string",
      "augmentationName": "string",
      "augmentationType": "cognitive|physical|sensory|genetic|bionic|pharmaceutical|cybernetic|neural|combat|stealth|social",
      "effectiveness": number (0-100),
      "progressUpdate": "string (2-3 sentences about their experience)",
      "currentValue": number,
      "previousValue": number,
      "duration": "string (e.g., '2 weeks', '3 months')",
      "achievements": ["string", "string"],
      "tags": ["string", "string"]
    }
  ]
}`

      const response = await invokeNova(promptText, true)
      const data = JSON.parse(response)
      
      const generatedPosts: CommunityPost[] = data.posts.map((p: any, index: number) => ({
        id: `post-${Date.now()}-${index}`,
        userId: `user-${index}`,
        username: p.username,
        userAvatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.username}`,
        augmentationName: p.augmentationName,
        augmentationType: p.augmentationType,
        effectiveness: p.effectiveness,
        progressUpdate: p.progressUpdate,
        achievements: p.achievements,
        metrics: {
          currentValue: p.currentValue,
          previousValue: p.previousValue,
          improvement: ((p.currentValue - p.previousValue) / p.previousValue * 100),
          duration: p.duration
        },
        timestamp: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
        likes: Math.floor(Math.random() * 500) + 50,
        comments: [],
        shares: Math.floor(Math.random() * 100) + 10,
        tags: p.tags,
        isVerified: Math.random() > 0.7,
        likedByUser: false
      }))

      setPosts(generatedPosts)
      toast.success('Community feed loaded!')
    } catch (error) {
      console.error('Error generating posts:', error)
      toast.error('Failed to load community feed')
    } finally {
      setIsLoadingAI(false)
    }
  }

  const generateRecommendations = async () => {
    if (userAugmentations.length === 0 || (posts || []).length === 0) {
      return
    }

    setIsLoadingRecommendations(true)
    try {
      const userAugSummary = userAugmentations.map(aug => ({
        name: aug.name,
        type: aug.type,
        effectiveness: aug.effectiveness,
        status: aug.status
      }))

      const postsData = (posts || []).map(post => ({
        id: post.id,
        augmentationName: post.augmentationName,
        augmentationType: post.augmentationType,
        effectiveness: post.effectiveness,
        progressUpdate: post.progressUpdate,
        tags: post.tags || [],
        achievements: post.achievements || []
      }))

      const promptText = `Analyze the user's augmentations and recommend the most relevant community posts for them.

User's Augmentations:
${JSON.stringify(userAugSummary, null, 2)}

Available Posts:
${JSON.stringify(postsData, null, 2)}

Based on the user's current augmentations, identify posts that would be most valuable to them. Consider:
1. Similar augmentation types they're already using
2. Complementary augmentations that could enhance their current stack
3. Posts with high effectiveness in areas they're exploring
4. Posts with relevant achievements or progress patterns
5. Posts addressing similar goals or challenges

Return as JSON with the top 5-8 most relevant post recommendations:
{
  "recommendations": [
    {
      "postId": "string",
      "relevanceScore": number (0-100),
      "reason": "string (one concise sentence explaining why this post is relevant to the user)"
    }
  ]
}`

      const response = await invokeNova(promptText, true)
      const data = JSON.parse(response)
      
      const postIds = data.recommendations.map((rec: any) => rec.postId)
      const reasons: Record<string, string> = {}
      data.recommendations.forEach((rec: any) => {
        reasons[rec.postId] = rec.reason
      })

      setRecommendedPostIds(postIds)
      setRecommendationReason(reasons)
      toast.success(`Found ${postIds.length} personalized recommendations!`)
    } catch (error) {
      console.error('Error generating recommendations:', error)
      toast.error('Failed to generate recommendations')
    } finally {
      setIsLoadingRecommendations(false)
    }
  }

  const handleLikePost = (postId: string) => {
    setPosts(current => 
      (current || []).map(post => 
        post.id === postId
          ? { 
              ...post, 
              likes: post.likedByUser ? post.likes - 1 : post.likes + 1,
              likedByUser: !post.likedByUser 
            }
          : post
      )
    )
  }

  const handleCommentPost = (post: CommunityPost) => {
    setSelectedPost(post)
    setShowCommentDialog(true)
  }

  const handleSubmitComment = () => {
    if (!selectedPost || !newComment.trim()) return

    const comment: CommunityComment = {
      id: `comment-${Date.now()}`,
      userId: 'current-user',
      username: currentUsername,
      userAvatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUsername}`,
      content: newComment,
      timestamp: new Date().toISOString(),
      likes: 0,
      likedByUser: false
    }

    setPosts(current =>
      (current || []).map(post =>
        post.id === selectedPost.id
          ? { ...post, comments: [...post.comments, comment] }
          : post
      )
    )

    toast.success('Comment posted!')
    setNewComment('')
    setShowCommentDialog(false)
    setSelectedPost(null)
  }

  const handleSharePost = (post: CommunityPost) => {
    const shareText = `Check out ${post.username}'s progress with ${post.augmentationName}! ${post.effectiveness}% effectiveness achieved.`
    
    if (navigator.share) {
      navigator.share({
        title: 'BioAugment AI - Community Post',
        text: shareText,
        url: window.location.href
      })
    } else {
      navigator.clipboard.writeText(shareText)
      toast.success('Post details copied to clipboard!')
    }
  }

  const filteredPosts = (posts || [])
    .filter(post => {
      if (typeFilter !== 'all' && post.augmentationType !== typeFilter) return false
      if (searchQuery && !post.augmentationName.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !post.username.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !post.progressUpdate.toLowerCase().includes(searchQuery.toLowerCase())) return false
      if (filter === 'recommended' && !recommendedPostIds.includes(post.id)) return false
      return true
    })
    .sort((a, b) => {
      if (filter === 'trending') return b.likes - a.likes
      if (filter === 'recent') return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      if (filter === 'recommended') {
        const aIndex = recommendedPostIds.indexOf(a.id)
        const bIndex = recommendedPostIds.indexOf(b.id)
        return aIndex - bIndex
      }
      return 0
    })

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date().getTime()
    const then = new Date(timestamp).getTime()
    const diff = now - then
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (days > 0) return `${days}d ago`
    if (hours > 0) return `${hours}h ago`
    if (minutes > 0) return `${minutes}m ago`
    return 'Just now'
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-2">Community Feed</h2>
            <p className="text-muted-foreground">Discover what other augmented individuals are achieving</p>
          </div>
          {(posts || []).length > 0 && (
            <Button
              onClick={generateInitialPosts}
              variant="outline"
              className="border-primary/30 hover:bg-primary/10"
              disabled={isLoadingAI}
            >
              <Fire size={20} className="mr-2 text-primary" weight="fill" />
              {isLoadingAI ? 'Refreshing...' : 'Refresh Feed'}
            </Button>
          )}
        </div>

        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <MagnifyingGlass size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search posts, users, augmentations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-card border-border"
            />
          </div>
          <div className="flex gap-2">
            <Select value={filter} onValueChange={(v) => setFilter(v as any)}>
              <SelectTrigger className="w-[140px] bg-card border-border">
                <FunnelSimple size={16} className="mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Posts</SelectItem>
                <SelectItem value="trending">Trending</SelectItem>
                <SelectItem value="recent">Recent</SelectItem>
                <SelectItem value="recommended">
                  <div className="flex items-center gap-2">
                    <Robot size={16} className="text-primary" />
                    Recommended
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as any)}>
              <SelectTrigger className="w-[160px] bg-card border-border">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="cognitive">Cognitive</SelectItem>
                <SelectItem value="physical">Physical</SelectItem>
                <SelectItem value="sensory">Sensory</SelectItem>
                <SelectItem value="neural">Neural</SelectItem>
                <SelectItem value="cybernetic">Cybernetic</SelectItem>
                <SelectItem value="combat">Combat</SelectItem>
                <SelectItem value="pharmaceutical">Pharmaceutical</SelectItem>
                <SelectItem value="genetic">Genetic</SelectItem>
                <SelectItem value="bionic">Bionic</SelectItem>
                <SelectItem value="stealth">Stealth</SelectItem>
                <SelectItem value="social">Social</SelectItem>
              </SelectContent>
            </Select>
            {userAugmentations.length > 0 && filter === 'recommended' && recommendedPostIds.length === 0 && (
              <Button
                onClick={generateRecommendations}
                variant="outline"
                className="border-primary/30 hover:bg-primary/10 whitespace-nowrap"
                disabled={isLoadingRecommendations}
              >
                <Robot size={20} className="mr-2 text-primary" weight="duotone" />
                {isLoadingRecommendations ? 'Analyzing...' : 'Get Recommendations'}
              </Button>
            )}
          </div>
        </div>
      </div>

      {isLoadingAI && (posts || []).length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4" />
          <p className="text-muted-foreground">Loading community feed...</p>
        </div>
      ) : filteredPosts.length === 0 ? (
        <Card className="p-12 text-center border-dashed">
          <Fire size={64} className="mx-auto text-muted-foreground mb-4" weight="duotone" />
          <h3 className="text-xl font-semibold text-foreground mb-2">No posts found</h3>
          <p className="text-muted-foreground mb-4">Try adjusting your filters or search query</p>
          {(posts || []).length === 0 && (
            <Button onClick={generateInitialPosts} className="bg-primary hover:bg-primary/90">
              <Fire size={20} className="mr-2" weight="fill" />
              Load Community Feed
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          <AnimatePresence>
            {filteredPosts.map((post) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                layout
              >
                <Card className="p-6 border-border bg-card/50 backdrop-blur-sm hover:border-primary/30 transition-all duration-300">
                  {filter === 'recommended' && recommendationReason[post.id] && (
                    <div className="mb-4 p-3 rounded-lg bg-primary/10 border border-primary/30">
                      <div className="flex items-start gap-2">
                        <Robot size={20} className="text-primary flex-shrink-0 mt-0.5" weight="duotone" />
                        <div>
                          <div className="text-xs font-semibold text-primary mb-1 flex items-center gap-2">
                            <Sparkle size={14} weight="fill" />
                            AI RECOMMENDATION
                          </div>
                          <p className="text-sm text-foreground/90">{recommendationReason[post.id]}</p>
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="flex items-start gap-4">
                    <Avatar className="w-12 h-12 border-2 border-primary/30">
                      <img src={post.userAvatar} alt={post.username} />
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-semibold text-foreground">{post.username}</span>
                        {post.isVerified && (
                          <CheckCircle size={16} className="text-primary" weight="fill" />
                        )}
                        <span className="text-muted-foreground text-sm">•</span>
                        <span className="text-muted-foreground text-sm flex items-center gap-1">
                          <Clock size={14} />
                          {formatTimeAgo(post.timestamp)}
                        </span>
                      </div>

                      <div className="mb-3">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="p-1.5 rounded-lg bg-primary/10">
                            <AugmentationIcon type={post.augmentationType} size={20} />
                          </div>
                          <div>
                            <h3 className="font-semibold text-foreground">{post.augmentationName}</h3>
                            <Badge variant="outline" className="text-xs capitalize">
                              {post.augmentationType}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <p className="text-foreground/90 mb-4 text-sm leading-relaxed">
                        {post.progressUpdate}
                      </p>

                      {post.metrics && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 p-4 rounded-lg bg-secondary/30 border border-border">
                          <div>
                            <div className="text-xs text-muted-foreground mb-1">Effectiveness</div>
                            <div className="text-xl font-bold font-mono text-primary">
                              {post.effectiveness}%
                            </div>
                          </div>
                          <div>
                            <div className="text-xs text-muted-foreground mb-1">Improvement</div>
                            <div className={`text-xl font-bold font-mono flex items-center gap-1 ${
                              post.metrics.improvement > 0 ? 'text-accent' : 'text-destructive'
                            }`}>
                              {post.metrics.improvement > 0 ? (
                                <TrendUp size={18} weight="bold" />
                              ) : (
                                <TrendDown size={18} weight="bold" />
                              )}
                              {post.metrics.improvement.toFixed(1)}%
                            </div>
                          </div>
                          <div>
                            <div className="text-xs text-muted-foreground mb-1">Current</div>
                            <div className="text-xl font-bold font-mono text-foreground">
                              {post.metrics.currentValue}
                            </div>
                          </div>
                          <div>
                            <div className="text-xs text-muted-foreground mb-1">Duration</div>
                            <div className="text-sm font-semibold text-foreground">
                              {post.metrics.duration}
                            </div>
                          </div>
                        </div>
                      )}

                      {post.achievements && post.achievements.length > 0 && (
                        <div className="mb-4">
                          <div className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                            <ArrowUp size={12} weight="bold" />
                            ACHIEVEMENTS
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {post.achievements.map((achievement, i) => (
                              <Badge key={i} className="bg-accent/20 text-accent border-accent/30">
                                {achievement}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {post.tags && post.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-4">
                          {post.tags.map((tag, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">
                              #{tag}
                            </Badge>
                          ))}
                        </div>
                      )}

                      <Separator className="my-4" />

                      <div className="flex items-center gap-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleLikePost(post.id)}
                          className={post.likedByUser ? 'text-destructive hover:text-destructive' : ''}
                        >
                          <Heart 
                            size={20} 
                            weight={post.likedByUser ? 'fill' : 'regular'}
                            className="mr-1.5"
                          />
                          {post.likes}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCommentPost(post)}
                        >
                          <ChatCircle size={20} className="mr-1.5" />
                          {post.comments.length}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSharePost(post)}
                        >
                          <ShareNetwork size={20} className="mr-1.5" />
                          {post.shares}
                        </Button>
                      </div>

                      {post.comments.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-border">
                          <div className="text-xs font-semibold text-muted-foreground mb-3">
                            COMMENTS ({post.comments.length})
                          </div>
                          <div className="space-y-3">
                            {post.comments.slice(0, 2).map(comment => (
                              <div key={comment.id} className="flex gap-3">
                                <Avatar className="w-8 h-8 border border-border">
                                  <img src={comment.userAvatar} alt={comment.username} />
                                </Avatar>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="text-sm font-semibold text-foreground">
                                      {comment.username}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                      {formatTimeAgo(comment.timestamp)}
                                    </span>
                                  </div>
                                  <p className="text-sm text-foreground/80">{comment.content}</p>
                                </div>
                              </div>
                            ))}
                            {post.comments.length > 2 && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleCommentPost(post)}
                                className="text-primary"
                              >
                                View all {post.comments.length} comments
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <Dialog open={showCommentDialog} onOpenChange={setShowCommentDialog}>
        <DialogContent className="max-w-2xl bg-card border-primary/30">
          <DialogHeader>
            <DialogTitle className="text-xl">Add Comment</DialogTitle>
            <DialogDescription>
              Share your thoughts on {selectedPost?.username}'s progress
            </DialogDescription>
          </DialogHeader>
          
          {selectedPost && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-secondary/30 border border-border">
                <div className="flex items-center gap-3 mb-2">
                  <Avatar className="w-10 h-10 border border-primary/30">
                    <img src={selectedPost.userAvatar} alt={selectedPost.username} />
                  </Avatar>
                  <div>
                    <div className="font-semibold text-foreground">{selectedPost.username}</div>
                    <div className="text-sm text-muted-foreground">{selectedPost.augmentationName}</div>
                  </div>
                </div>
                <p className="text-sm text-foreground/80">{selectedPost.progressUpdate}</p>
              </div>

              {selectedPost.comments.length > 0 && (
                <div>
                  <div className="text-sm font-semibold text-foreground mb-3">
                    Comments ({selectedPost.comments.length})
                  </div>
                  <ScrollArea className="h-[200px] pr-4">
                    <div className="space-y-3">
                      {selectedPost.comments.map(comment => (
                        <div key={comment.id} className="flex gap-3">
                          <Avatar className="w-8 h-8 border border-border">
                            <img src={comment.userAvatar} alt={comment.username} />
                          </Avatar>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-sm font-semibold">{comment.username}</span>
                              <span className="text-xs text-muted-foreground">
                                {formatTimeAgo(comment.timestamp)}
                              </span>
                            </div>
                            <p className="text-sm text-foreground/80">{comment.content}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}

              <div className="space-y-3">
                <Textarea
                  placeholder="Write your comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="min-h-[100px] bg-background border-input"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowCommentDialog(false)
                      setNewComment('')
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSubmitComment}
                    disabled={!newComment.trim()}
                    className="bg-primary hover:bg-primary/90"
                  >
                    <ChatCircle size={18} className="mr-2" />
                    Post Comment
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
