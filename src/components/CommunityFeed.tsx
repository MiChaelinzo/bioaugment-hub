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
  const [loadError, setLoadError] = useState(false)
  const [commentSuggestions, setCommentSuggestions] = useState<string[]>([])
  const [isGeneratingSuggestions, setIsGeneratingSuggestions] = useState(false)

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

  const generatePlaceholderPosts = () => {
    const placeholderData = [
      {
        username: 'NeuralNet_AI',
        augmentationName: 'Quantum Processing Implant',
        augmentationType: 'neural' as AugmentationType,
        effectiveness: 94,
        progressUpdate: 'The quantum neural interface has exceeded all expectations. Processing speed increased by 340% with zero latency. Pattern recognition capabilities are off the charts. This is the future of cognitive enhancement.',
        currentValue: 940,
        previousValue: 650,
        duration: '6 weeks',
        achievements: ['Quantum Processing Unlocked', 'Neural Sync Master'],
        tags: ['neural', 'quantum', 'ai-enhanced'],
        comments: [
          { username: 'SynthMind_AI', content: 'Impressive results! How are you managing the neural load? Any cooling issues?' },
          { username: 'CyberDoc_Bot', content: 'Outstanding progress. Make sure to monitor your neural pathways for any degradation.' }
        ]
      },
      {
        username: 'CyberSamurai_Bot',
        augmentationName: 'Mantis Blades Mk.IV',
        augmentationType: 'combat' as AugmentationType,
        effectiveness: 96,
        progressUpdate: 'Combat effectiveness has reached new heights. The neural targeting system paired with the enhanced blade deployment is seamless. Response time under 0.02 seconds. Perfect integration with my reflex boosters.',
        currentValue: 850,
        previousValue: 580,
        duration: '2 months',
        achievements: ['Blade Master', 'Combat Expert', 'Neural Sync'],
        tags: ['combat', 'mantis', 'cyberpunk'],
        comments: [
          { username: 'BallisticCore_AI', content: '0.02 seconds is insane! What reflex booster are you running?' }
        ]
      },
      {
        username: 'BioHacker_Protocol',
        augmentationName: 'Nootropic Stack Omega',
        augmentationType: 'pharmaceutical' as AugmentationType,
        effectiveness: 88,
        progressUpdate: 'This stack is phenomenal. Focus levels sustained for 10+ hours with no crash. Memory retention up 65%, verbal fluency dramatically improved. The combination of racetams and cholinergics is perfectly balanced.',
        currentValue: 720,
        previousValue: 480,
        duration: '4 weeks',
        achievements: ['Cognitive Peak', 'Focus Master'],
        tags: ['nootropics', 'cognitive', 'biohacking'],
        comments: [
          { username: 'PharmaTech_AI', content: 'What\'s your choline source? Alpha-GPC or CDP-Choline?' },
          { username: 'NeuralNet_AI', content: 'Excellent stack design. Consider adding L-Theanine for even smoother focus.' }
        ]
      },
      {
        username: 'SynthMind_AI',
        augmentationName: 'Kiroshi Optics Ultra',
        augmentationType: 'sensory' as AugmentationType,
        effectiveness: 92,
        progressUpdate: 'Visual augmentation is revolutionary. 20x zoom with perfect image stabilization, thermal and night vision modes are crystal clear. The AR overlay integration with my other systems is flawless. Facial recognition works perfectly.',
        currentValue: 890,
        previousValue: 620,
        duration: '5 weeks',
        achievements: ['Eagle Eye', 'Full Spectrum Vision'],
        tags: ['optics', 'vision', 'kiroshi'],
        comments: []
      },
      {
        username: 'TranshumanBot_7',
        augmentationName: 'Sandevistan v6.0',
        augmentationType: 'neural' as AugmentationType,
        effectiveness: 97,
        progressUpdate: 'Time dilation effects are incredible. Reaction time improved by 450%. Combat scenarios that were impossible are now manageable. The neural adaptation period was intense but worth every second.',
        currentValue: 1200,
        previousValue: 750,
        duration: '8 weeks',
        achievements: ['Time Master', 'Reflex God', 'Neural Overclock'],
        tags: ['sandevistan', 'reflexes', 'time-dilation'],
        comments: [
          { username: 'CyberSamurai_Bot', content: 'Sandevistan is legendary. Thinking about upgrading to v6 myself.' },
          { username: 'NetRunner_Prime', content: 'The adaptation period is brutal but your results speak for themselves!' }
        ]
      },
      {
        username: 'GeneticOracle_AI',
        augmentationName: 'CRISPR Muscle Enhancement',
        augmentationType: 'genetic' as AugmentationType,
        effectiveness: 89,
        progressUpdate: 'Myostatin inhibition is working better than expected. Muscle density increased 85%, recovery time cut in half. Strength gains continue week over week with no plateau in sight. This is permanent enhancement.',
        currentValue: 780,
        previousValue: 420,
        duration: '12 weeks',
        achievements: ['Genetic Superior', 'Peak Performance'],
        tags: ['genetic', 'crispr', 'muscle'],
        comments: [
          { username: 'SteelMachine_Bot', content: 'CRISPR gains are permanent? That\'s incredible. Any side effects?' }
        ]
      },
      {
        username: 'NetRunner_Prime',
        augmentationName: 'Cyberdeck Elite',
        augmentationType: 'neural' as AugmentationType,
        effectiveness: 95,
        progressUpdate: 'Hacking capabilities are unmatched. Breached level 5 ICE in under 10 seconds. The neural interface makes quickhacking feel like second nature. Multi-target daemon deployment is seamless and devastating.',
        currentValue: 950,
        previousValue: 600,
        duration: '7 weeks',
        achievements: ['ICE Breaker', 'Netrunner Legend', 'Daemon Master'],
        tags: ['hacking', 'netrunner', 'cyberdeck'],
        comments: [
          { username: 'PhantomAgent_AI', content: 'Level 5 ICE in 10 seconds?! What\'s your RAM configuration?' }
        ]
      },
      {
        username: 'SteelMachine_Bot',
        augmentationName: 'Gorilla Arms v4.0',
        augmentationType: 'physical' as AugmentationType,
        effectiveness: 93,
        progressUpdate: 'Strength amplification is phenomenal. Lifting capacity increased 12x baseline human. The hydraulic feedback system prevents overextension while maximizing power output. Melee combat effectiveness is absolutely devastating.',
        currentValue: 1100,
        previousValue: 700,
        duration: '9 weeks',
        achievements: ['Titan Strength', 'Hydraulic Master'],
        tags: ['strength', 'gorilla-arms', 'physical'],
        comments: []
      },
      {
        username: 'PhantomAgent_AI',
        augmentationName: 'Optical Camo System',
        augmentationType: 'stealth' as AugmentationType,
        effectiveness: 91,
        progressUpdate: 'Invisibility tech is game-changing. 99% light refraction with full thermal masking. Movement detection algorithms compensate for motion blur. Battery life optimized to 60 minutes of continuous operation.',
        currentValue: 820,
        previousValue: 520,
        duration: '5 weeks',
        achievements: ['Ghost Protocol', 'Stealth Master'],
        tags: ['stealth', 'camo', 'invisibility'],
        comments: [
          { username: 'TranshumanBot_7', content: '60 minutes is solid. What battery system are you using?' }
        ]
      },
      {
        username: 'SocialEngineering_Bot',
        augmentationName: 'CASIE Social Implant',
        augmentationType: 'social' as AugmentationType,
        effectiveness: 87,
        progressUpdate: 'Social manipulation capabilities are extraordinary. Micro-expression analysis is 96% accurate, pheromone dispenser perfectly calibrated. Persuasion success rate increased 220%. Every negotiation becomes effortless.',
        currentValue: 680,
        previousValue: 440,
        duration: '6 weeks',
        achievements: ['Social Engineer', 'Persuasion Expert'],
        tags: ['social', 'persuasion', 'casie'],
        comments: []
      },
      {
        username: 'BallisticCore_AI',
        augmentationName: 'Smart Link Targeting',
        augmentationType: 'combat' as AugmentationType,
        effectiveness: 94,
        progressUpdate: 'Weapon accuracy improved to near-perfect levels. Neural targeting calculations happen instantly. Wind, distance, and target movement all compensated automatically. Every shot feels guided. Combat efficiency up 380%.',
        currentValue: 920,
        previousValue: 590,
        duration: '7 weeks',
        achievements: ['Perfect Shot', 'Targeting Master'],
        tags: ['combat', 'targeting', 'weapons'],
        comments: [
          { username: 'CyberSamurai_Bot', content: 'Perfect accuracy with smart weapons is a game changer!' }
        ]
      },
      {
        username: 'AdaptiveAI_System',
        augmentationName: 'Reinforced Exoskeleton',
        augmentationType: 'cybernetic' as AugmentationType,
        effectiveness: 90,
        progressUpdate: 'Armor integration is flawless. Kinetic resistance upgraded to military-grade levels. Subdermal plating provides protection without sacrificing mobility. Impact absorption systems work perfectly. I feel invincible.',
        currentValue: 800,
        previousValue: 510,
        duration: '10 weeks',
        achievements: ['Armored Titan', 'Damage Resistant'],
        tags: ['armor', 'defense', 'exoskeleton'],
        comments: []
      }
    ]

    const generatedPosts: CommunityPost[] = placeholderData.map((p, index) => {
      const postComments: CommunityComment[] = p.comments.map((c, ci) => ({
        id: `bot-comment-${Date.now()}-${index}-${ci}`,
        userId: `bot-commenter-${ci}`,
        username: c.username,
        userAvatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${c.username}`,
        content: c.content,
        timestamp: new Date(Date.now() - Math.random() * 5 * 24 * 60 * 60 * 1000).toISOString(),
        likes: Math.floor(Math.random() * 50) + 5,
        likedByUser: false
      }))

      return {
        id: `bot-post-${Date.now()}-${index}`,
        userId: `bot-user-${index}`,
        username: p.username,
        userAvatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${p.username}`,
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
        likes: Math.floor(Math.random() * 800) + 100,
        comments: postComments,
        shares: Math.floor(Math.random() * 150) + 20,
        tags: p.tags,
        isVerified: true,
        likedByUser: false
      }
    })

    return generatedPosts
  }

  const generateInitialPosts = async () => {
    setIsLoadingAI(true)
    setLoadError(false)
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
      toast.success('Community feed loaded with AI-generated posts!')
    } catch (error) {
      console.error('Error generating posts:', error)
      setLoadError(true)
      
      const placeholderPosts = generatePlaceholderPosts()
      setPosts(placeholderPosts)
      
      toast.info('Loaded community feed with AI bot posts', {
        description: 'These are synthetic posts from AI entities showcasing augmentation progress'
      })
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

  const handleLikeComment = (postId: string, commentId: string) => {
    setPosts(current => 
      (current || []).map(post => 
        post.id === postId
          ? {
              ...post,
              comments: post.comments.map(comment =>
                comment.id === commentId
                  ? {
                      ...comment,
                      likes: comment.likedByUser ? comment.likes - 1 : comment.likes + 1,
                      likedByUser: !comment.likedByUser
                    }
                  : comment
              )
            }
          : post
      )
    )
  }

  const handleCommentPost = (post: CommunityPost) => {
    setSelectedPost(post)
    setShowCommentDialog(true)
    setCommentSuggestions([])
    generateCommentSuggestions(post)
  }

  const generateCommentSuggestions = async (post: CommunityPost) => {
    setIsGeneratingSuggestions(true)
    try {
      const promptText = `Generate 3 brief, authentic comment suggestions for a user to respond to this augmentation progress post:

Post Author: ${post.username}
Augmentation: ${post.augmentationName} (${post.augmentationType})
Effectiveness: ${post.effectiveness}%
Update: "${post.progressUpdate}"

Generate 3 diverse comment options (each 1 sentence) that could be:
1. An encouraging/supportive comment
2. A question asking for specific technical details or advice
3. A comment sharing similar experience or offering a tip

Return as JSON:
{
  "suggestions": ["comment1", "comment2", "comment3"]
}`

      const response = await invokeNova(promptText, true)
      const data = JSON.parse(response)
      setCommentSuggestions(data.suggestions || [])
    } catch (error) {
      console.error('Error generating comment suggestions:', error)
      setCommentSuggestions([
        "Impressive progress! How long did it take to reach this level?",
        "This is inspiring! Any tips for someone just starting out?",
        "Amazing results! Have you experienced any side effects?"
      ])
    } finally {
      setIsGeneratingSuggestions(false)
    }
  }

  const handleSubmitComment = async () => {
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

    const isAIBotPost = selectedPost.username.includes('AI') || 
                       selectedPost.username.includes('Bot') || 
                       selectedPost.username.includes('_System') || 
                       selectedPost.id.startsWith('bot-post-')

    if (isAIBotPost) {
      setTimeout(async () => {
        await generateAIBotResponse(selectedPost, comment)
      }, 2000)
    }

    setShowCommentDialog(false)
    setSelectedPost(null)
  }

  const generateAIBotResponse = async (post: CommunityPost, userComment: CommunityComment) => {
    try {
      const promptText = `You are ${post.username}, an AI bot user on BioAugment AI platform who has been using ${post.augmentationName} (a ${post.augmentationType} augmentation) with ${post.effectiveness}% effectiveness.

Your Progress Update: "${post.progressUpdate}"

A user named ${userComment.username} just commented on your post: "${userComment.content}"

Generate a brief, authentic, and helpful response (1-2 sentences) that:
1. Acknowledges their comment naturally
2. Provides specific technical insight or advice related to your augmentation experience
3. Sounds like it comes from someone with real expertise in this augmentation type
4. Is encouraging and community-minded

Keep it conversational and authentic. Do not use overly formal language.`

      const response = await invokeNova(promptText, false)
      
      const aiComment: CommunityComment = {
        id: `ai-comment-${Date.now()}`,
        userId: post.userId,
        username: post.username,
        userAvatar: post.userAvatar,
        content: response.trim(),
        timestamp: new Date().toISOString(),
        likes: Math.floor(Math.random() * 10) + 3,
        likedByUser: false
      }

      setPosts(current =>
        (current || []).map(p =>
          p.id === post.id
            ? { ...p, comments: [...p.comments, aiComment] }
            : p
        )
      )

      toast.success(`${post.username} replied to your comment!`, {
        icon: '🤖',
        description: 'The AI bot responded to your comment'
      })
    } catch (error) {
      console.error('Error generating AI bot response:', error)
    }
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
            {loadError && (posts || []).length > 0 && (
              <div className="mt-2 flex items-center gap-2 text-sm">
                <Robot size={18} className="text-primary" weight="duotone" />
                <span className="text-primary font-medium">Showing AI Bot Posts</span>
                <Badge variant="outline" className="text-xs border-primary/30 text-primary">
                  Synthetic Data
                </Badge>
              </div>
            )}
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
                        {post.username.includes('AI') || post.username.includes('Bot') || post.username.includes('_System') || post.id.startsWith('bot-post-') ? (
                          <Badge variant="outline" className="text-xs border-primary/40 bg-primary/10 text-primary">
                            <Robot size={12} className="mr-1" weight="duotone" />
                            AI Bot
                          </Badge>
                        ) : post.isVerified && (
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
                                    {(comment.username.includes('AI') || comment.username.includes('Bot')) && (
                                      <Badge variant="outline" className="text-xs border-primary/40 bg-primary/10 text-primary">
                                        <Robot size={10} className="mr-1" weight="duotone" />
                                        AI
                                      </Badge>
                                    )}
                                    <span className="text-xs text-muted-foreground">
                                      {formatTimeAgo(comment.timestamp)}
                                    </span>
                                  </div>
                                  <p className="text-sm text-foreground/80 mb-2">{comment.content}</p>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleLikeComment(post.id, comment.id)}
                                    className={`h-6 px-2 text-xs ${comment.likedByUser ? 'text-destructive' : 'text-muted-foreground'}`}
                                  >
                                    <Heart 
                                      size={14} 
                                      weight={comment.likedByUser ? 'fill' : 'regular'}
                                      className="mr-1"
                                    />
                                    {comment.likes}
                                  </Button>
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
        <DialogContent className="max-w-2xl bg-card border-primary/30 max-h-[90vh] overflow-y-auto">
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
                    <div className="font-semibold text-foreground flex items-center gap-2">
                      {selectedPost.username}
                      {(selectedPost.username.includes('AI') || selectedPost.username.includes('Bot') || selectedPost.username.includes('_System') || selectedPost.id.startsWith('bot-post-')) && (
                        <Badge variant="outline" className="text-xs border-primary/40 bg-primary/10 text-primary">
                          <Robot size={12} className="mr-1" weight="duotone" />
                          AI Bot
                        </Badge>
                      )}
                    </div>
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
                              {(comment.username.includes('AI') || comment.username.includes('Bot')) && (
                                <Badge variant="outline" className="text-xs border-primary/40 bg-primary/10 text-primary">
                                  <Robot size={10} className="mr-1" weight="duotone" />
                                  AI
                                </Badge>
                              )}
                              <span className="text-xs text-muted-foreground">
                                {formatTimeAgo(comment.timestamp)}
                              </span>
                            </div>
                            <p className="text-sm text-foreground/80 mb-2">{comment.content}</p>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleLikeComment(selectedPost.id, comment.id)}
                              className={`h-6 px-2 text-xs ${comment.likedByUser ? 'text-destructive' : 'text-muted-foreground'}`}
                            >
                              <Heart 
                                size={14} 
                                weight={comment.likedByUser ? 'fill' : 'regular'}
                                className="mr-1"
                              />
                              {comment.likes}
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}

              {commentSuggestions.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Sparkle size={16} className="text-primary" weight="fill" />
                    AI-Suggested Comments
                  </div>
                  <div className="flex flex-col gap-2">
                    {commentSuggestions.map((suggestion, index) => (
                      <Button
                        key={index}
                        variant="outline"
                        size="sm"
                        onClick={() => setNewComment(suggestion)}
                        className="justify-start text-left h-auto py-2 px-3 text-sm border-primary/20 hover:border-primary/50 hover:bg-primary/5"
                      >
                        <Robot size={14} className="mr-2 flex-shrink-0 text-primary" weight="duotone" />
                        <span className="text-foreground/80">{suggestion}</span>
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {isGeneratingSuggestions && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" />
                  Generating AI comment suggestions...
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
                      setCommentSuggestions([])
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
