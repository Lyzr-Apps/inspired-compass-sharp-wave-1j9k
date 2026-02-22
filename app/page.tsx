'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { FiHome, FiCompass, FiEdit, FiUser, FiBell, FiPlusCircle, FiHeart, FiHelpCircle, FiFolder, FiShare2, FiBookmark, FiMessageCircle, FiThumbsUp, FiChevronDown, FiChevronUp, FiCheck, FiAlertCircle, FiRefreshCw, FiEye, FiStar, FiAward, FiTrendingUp, FiUsers, FiZap, FiTarget, FiGlobe, FiLock, FiShield, FiDatabase, FiActivity } from 'react-icons/fi'
import { FiEdit3 as FiPenTool } from 'react-icons/fi'

// ---- Agent IDs ----
const AGENT_CONNECTION = '699a86fdd5e86513c94d31c0'
const AGENT_CREATIVE = '699a86fe482d2b477bfc47e9'
const AGENT_IMPACT = '699a86fe482d2b477bfc47eb'

// ---- Types ----
interface Recommendation {
  name: string
  bio: string
  shared_interests: string[]
  match_score: number
  match_reason: string
  suggested_action: string
}

interface ConnectionResponse {
  recommendations: Recommendation[]
  summary: string
}

interface CreativeResponse {
  title: string
  body: string
  suggested_tags: string[]
  post_type: string
  writing_tips: string
}

interface ImpactResponse {
  narrative_summary: string
  key_achievements: string[]
  engagement_highlights: string
  community_impact: string
  growth_suggestions: string[]
  impact_score: number
}

interface FeedPost {
  id: number
  author: string
  initials: string
  color: string
  text: string
  likes: number
  comments: number
  category: string
  timeAgo: string
}

interface Badge {
  id: number
  label: string
  icon: React.ReactNode
  earned: string
  color: string
}

// ---- Helpers ----
function parseAgentResult(result: any): any {
  let data = result?.response?.result
  if (typeof data === 'string') {
    try { data = JSON.parse(data) } catch { /* keep as string */ }
  }
  return data
}

function getInitials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

const AVATAR_COLORS = [
  'bg-rose-400', 'bg-pink-400', 'bg-fuchsia-400', 'bg-purple-400',
  'bg-violet-400', 'bg-indigo-400', 'bg-blue-400', 'bg-teal-400',
  'bg-emerald-400', 'bg-amber-400', 'bg-orange-400', 'bg-red-400',
]

function avatarColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

// ---- Markdown renderer ----
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ---- Mock data ----
const MOCK_FEED: FeedPost[] = [
  { id: 1, author: 'Sofia Chen', initials: 'SC', color: 'bg-rose-400', text: 'Just launched my open-source sustainability tracker! Looking for collaborators who are passionate about climate data.', likes: 24, comments: 8, category: 'Project', timeAgo: '2h ago' },
  { id: 2, author: 'Marcus Williams', initials: 'MW', color: 'bg-purple-400', text: 'Reflections on my first month of mentoring: the joy of watching someone else grow is unmatched.', likes: 41, comments: 12, category: 'Mentorship', timeAgo: '4h ago' },
  { id: 3, author: 'Priya Nair', initials: 'PN', color: 'bg-teal-400', text: 'Wrote a short poem about digital connection and loneliness. Would love your thoughts.', likes: 18, comments: 5, category: 'Creative', timeAgo: '6h ago' },
  { id: 4, author: 'James Okonkwo', initials: 'JO', color: 'bg-amber-400', text: 'Hosting a virtual workshop on accessible web design next Friday. All skill levels welcome!', likes: 33, comments: 15, category: 'Event', timeAgo: '8h ago' },
  { id: 5, author: 'Luna Martinez', initials: 'LM', color: 'bg-indigo-400', text: 'Grateful for this community. Found two collaborators for my music education app through Discover!', likes: 56, comments: 20, category: 'Support', timeAgo: '12h ago' },
  { id: 6, author: 'Aiden Park', initials: 'AP', color: 'bg-emerald-400', text: 'Exploring how AI can make creative writing more inclusive. Any writers interested in a co-lab?', likes: 29, comments: 9, category: 'Creative', timeAgo: '1d ago' },
]

const INTEREST_TAGS = ['Art', 'Technology', 'Mentorship', 'Writing', 'Music', 'Sustainability', 'Education', 'Health']

const MOCK_BADGES: Badge[] = [
  { id: 1, label: 'Community Builder', icon: <FiUsers className="w-5 h-5" />, earned: 'Jan 2025', color: 'bg-rose-100 text-rose-600' },
  { id: 2, label: 'First Post', icon: <FiEdit className="w-5 h-5" />, earned: 'Dec 2024', color: 'bg-pink-100 text-pink-600' },
  { id: 3, label: 'Helpful Mentor', icon: <FiHeart className="w-5 h-5" />, earned: 'Feb 2025', color: 'bg-purple-100 text-purple-600' },
  { id: 4, label: 'Week Streak', icon: <FiZap className="w-5 h-5" />, earned: 'Feb 2025', color: 'bg-amber-100 text-amber-600' },
  { id: 5, label: 'Creative Spirit', icon: <FiStar className="w-5 h-5" />, earned: 'Jan 2025', color: 'bg-indigo-100 text-indigo-600' },
  { id: 6, label: 'Top Connector', icon: <FiGlobe className="w-5 h-5" />, earned: 'Dec 2024', color: 'bg-teal-100 text-teal-600' },
  { id: 7, label: 'Impact Driver', icon: <FiTarget className="w-5 h-5" />, earned: 'Nov 2024', color: 'bg-emerald-100 text-emerald-600' },
  { id: 8, label: 'Early Adopter', icon: <FiAward className="w-5 h-5" />, earned: 'Oct 2024', color: 'bg-orange-100 text-orange-600' },
]

const MOCK_LEADERBOARD = [
  { rank: 1, name: 'Sofia Chen', points: 2340, badge: 'Community Builder' },
  { rank: 2, name: 'Marcus Williams', points: 2180, badge: 'Helpful Mentor' },
  { rank: 3, name: 'Luna Martinez', points: 1920, badge: 'Top Connector' },
  { rank: 4, name: 'James Okonkwo', points: 1650, badge: 'Impact Driver' },
  { rank: 5, name: 'Priya Nair', points: 1520, badge: 'Creative Spirit' },
]

const SAMPLE_CONNECTIONS: Recommendation[] = [
  { name: 'Elena Rodriguez', bio: 'UX designer passionate about accessible tech and community-driven design sprints.', shared_interests: ['Technology', 'Art', 'Education'], match_score: 92, match_reason: 'Strong overlap in design-driven tech and educational accessibility.', suggested_action: 'Invite to collaborate on your accessibility project.' },
  { name: 'David Kim', bio: 'Music producer and educator building tools for collaborative songwriting online.', shared_interests: ['Music', 'Technology', 'Writing'], match_score: 87, match_reason: 'Shared interest in creative tech tools and music education.', suggested_action: 'Share your thoughts on music collaboration platforms.' },
  { name: 'Amara Obi', bio: 'Environmental scientist using data storytelling to drive climate awareness.', shared_interests: ['Sustainability', 'Writing', 'Education'], match_score: 84, match_reason: 'Both passionate about sustainability and content creation.', suggested_action: 'Attend her upcoming data storytelling workshop.' },
  { name: 'Kai Tanaka', bio: 'Full-stack developer and open-source advocate with a love for mentoring beginners.', shared_interests: ['Technology', 'Mentorship'], match_score: 79, match_reason: 'Aligned values around mentorship and building in the open.', suggested_action: 'Ask about joining the open-source mentorship circle.' },
]

const SAMPLE_CREATIVE: CreativeResponse = {
  title: 'Building Bridges: How Cross-Disciplinary Mentorship Changed My Perspective',
  body: 'When I first joined Inspired Compass, I assumed mentorship meant finding someone in my exact field. I was wrong -- and that surprise became the most valuable lesson of my journey.\n\nMy mentor, a marine biologist, taught me to see software architecture through the lens of ecosystems. Every module became a species; every API, a symbiotic relationship. The metaphor unlocked creativity I never knew I had.\n\n**What I learned:**\n- Diversity in mentorship creates resilience in thinking\n- The best ideas live at the intersection of disciplines\n- Vulnerability is the gateway to genuine growth\n\nIf you are considering a mentor outside your comfort zone, take the leap. The compass points to growth, not comfort.',
  suggested_tags: ['Mentorship', 'Growth', 'Cross-Disciplinary', 'Personal Story'],
  post_type: 'Creative',
  writing_tips: 'Consider adding a specific example or anecdote from a mentoring session to make your narrative more vivid. You could also end with a question to invite community discussion.'
}

const SAMPLE_IMPACT: ImpactResponse = {
  narrative_summary: 'Alex has been an outstanding contributor to the Inspired Compass community over the past 3 months. With consistent engagement and thoughtful contributions, Alex has helped shape conversations around technology, mentorship, and sustainability. Their posts regularly spark meaningful discussions, and their mentorship efforts have directly supported 4 new community members in finding their footing.',
  key_achievements: [
    'Published 12 community posts with an average of 28 engagements each',
    'Mentored 4 new members through the onboarding process',
    'Contributed to 3 collaborative projects across different interest areas',
    'Earned 8 community badges including "Helpful Mentor" and "Creative Spirit"',
    'Maintained a 12-day active contribution streak',
  ],
  engagement_highlights: 'Alex\'s posts in the Technology and Mentorship categories receive 40% more engagement than the community average. Their comment-to-post ratio of 3.2 shows a highly interactive and supportive presence.',
  community_impact: 'Through active mentorship and collaborative projects, Alex has contributed to a 15% increase in new member retention within their interest circles. Their sustainability-focused project attracted 18 new participants.',
  growth_suggestions: [
    'Consider hosting a live workshop or AMA session to share your mentorship insights',
    'Explore cross-posting in the Music and Art categories to expand your reach',
    'Collaborate with other top contributors on a community guide for newcomers',
    'Set a goal to participate in two new collaborative projects next month',
  ],
  impact_score: 82,
}

// ---- Skeleton Components ----
function SkeletonCard() {
  return (
    <div className="rounded-xl p-6 space-y-3">
      <div className="skeleton h-5 w-3/4" />
      <div className="skeleton h-4 w-full" />
      <div className="skeleton h-4 w-5/6" />
      <div className="flex gap-2 mt-2">
        <div className="skeleton h-6 w-16 rounded-full" />
        <div className="skeleton h-6 w-20 rounded-full" />
      </div>
    </div>
  )
}

function SkeletonImpact() {
  return (
    <div className="space-y-4">
      <div className="skeleton h-6 w-1/2" />
      <div className="skeleton h-4 w-full" />
      <div className="skeleton h-4 w-full" />
      <div className="skeleton h-4 w-3/4" />
      <div className="flex gap-3 mt-4">
        <div className="skeleton h-24 w-24 rounded-full" />
        <div className="space-y-2 flex-1">
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-5/6" />
          <div className="skeleton h-4 w-2/3" />
        </div>
      </div>
    </div>
  )
}

// ---- Score Ring ----
function ScoreRing({ score, size = 100 }: { score: number; size?: number }) {
  const radius = (size - 12) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="hsl(350, 20%, 90%)" strokeWidth="8" />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="hsl(346, 77%, 50%)" strokeWidth="8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} className="transition-all duration-1000" />
      </svg>
      <span className="absolute text-xl font-bold text-foreground">{score}</span>
    </div>
  )
}

// ---- Avatar ----
function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const sizeClasses = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-12 h-12 text-base', xl: 'w-20 h-20 text-2xl' }
  return (
    <div className={`${sizeClasses[size]} ${avatarColor(name)} rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0`}>
      {getInitials(name)}
    </div>
  )
}

// ---- Inline Alert ----
function InlineAlert({ type, message, onRetry }: { type: 'error' | 'success' | 'info'; message: string; onRetry?: () => void }) {
  const styles = {
    error: 'bg-red-50 border-red-200 text-red-700',
    success: 'bg-green-50 border-green-200 text-green-700',
    info: 'bg-blue-50 border-blue-200 text-blue-700',
  }
  const icons = {
    error: <FiAlertCircle className="w-4 h-4 flex-shrink-0" />,
    success: <FiCheck className="w-4 h-4 flex-shrink-0" />,
    info: <FiCompass className="w-4 h-4 flex-shrink-0" />,
  }
  return (
    <div className={`flex items-center gap-3 p-4 rounded-xl border ${styles[type]}`}>
      {icons[type]}
      <span className="text-sm flex-1">{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="text-sm font-medium underline underline-offset-2 hover:opacity-80 flex items-center gap-1">
          <FiRefreshCw className="w-3 h-3" /> Retry
        </button>
      )}
    </div>
  )
}

// ---- Tab type ----
type TabId = 'home' | 'discover' | 'create' | 'profile'
type ProfileSub = 'about' | 'privacy' | 'data'

// ---- ErrorBoundary ----
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================
// =================== MAIN PAGE ==============================
// ============================================================
export default function Page() {
  // ---- Navigation State ----
  const [activeTab, setActiveTab] = useState<TabId>('home')
  const [showRecognition, setShowRecognition] = useState(false)
  const [sampleData, setSampleData] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // ---- Discover State ----
  const [selectedInterests, setSelectedInterests] = useState<string[]>([])
  const [discoverLoading, setDiscoverLoading] = useState(false)
  const [discoverError, setDiscoverError] = useState<string | null>(null)
  const [connections, setConnections] = useState<Recommendation[]>([])
  const [connectionSummary, setConnectionSummary] = useState('')
  const [savedConnections, setSavedConnections] = useState<Set<string>>(new Set())

  // ---- Create State ----
  const [postType, setPostType] = useState('Creative')
  const [postTitle, setPostTitle] = useState('')
  const [postBody, setPostBody] = useState('')
  const [suggestedTags, setSuggestedTags] = useState<string[]>([])
  const [writingTips, setWritingTips] = useState('')
  const [createLoading, setCreateLoading] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [publishSuccess, setPublishSuccess] = useState(false)

  // ---- Recognition State ----
  const [impactLoading, setImpactLoading] = useState(false)
  const [impactError, setImpactError] = useState<string | null>(null)
  const [impactData, setImpactData] = useState<ImpactResponse | null>(null)
  const [showLeaderboard, setShowLeaderboard] = useState(false)
  const [shareSuccess, setShareSuccess] = useState(false)

  // ---- Profile State ----
  const [profileSub, setProfileSub] = useState<ProfileSub>('about')
  const [editingProfile, setEditingProfile] = useState(false)
  const [profileBio, setProfileBio] = useState('Passionate about technology, mentorship, and building meaningful connections across disciplines.')
  const [profileInterests, setProfileInterests] = useState(['Technology', 'Mentorship', 'Sustainability', 'Writing'])
  const [profileSkills, setProfileSkills] = useState(['React', 'Python', 'UX Design', 'Technical Writing'])
  const [profileGoals, setProfileGoals] = useState('Mentor 10 newcomers and launch a collaborative open-source project this quarter.')
  const [privacyVisible, setPrivacyVisible] = useState(true)
  const [privacyConnections, setPrivacyConnections] = useState(true)
  const [privacyFeed, setPrivacyFeed] = useState(false)

  // ---- Notifications ----
  const [notifCount] = useState(3)

  // ---- Sample data effects ----
  useEffect(() => {
    if (sampleData) {
      setConnections(SAMPLE_CONNECTIONS)
      setConnectionSummary('Based on your interests in Technology, Mentorship, and Sustainability, we found 4 highly compatible community members.')
      setSelectedInterests(['Technology', 'Mentorship', 'Sustainability'])
      setPostTitle(SAMPLE_CREATIVE.title)
      setPostBody(SAMPLE_CREATIVE.body)
      setSuggestedTags(SAMPLE_CREATIVE.suggested_tags)
      setWritingTips(SAMPLE_CREATIVE.writing_tips)
      setImpactData(SAMPLE_IMPACT)
    } else {
      setConnections([])
      setConnectionSummary('')
      setPostTitle('')
      setPostBody('')
      setSuggestedTags([])
      setWritingTips('')
      setImpactData(null)
    }
  }, [sampleData])

  // ---- Agent Calls ----
  const handleFindConnections = useCallback(async () => {
    if (selectedInterests.length === 0) return
    setDiscoverLoading(true)
    setDiscoverError(null)
    setActiveAgentId(AGENT_CONNECTION)
    try {
      const message = `Find community members who share interests in: ${selectedInterests.join(', ')}. I am looking for meaningful connections for collaboration and learning.`
      const result = await callAIAgent(message, AGENT_CONNECTION)
      if (result.success) {
        const data = parseAgentResult(result)
        const recs = Array.isArray(data?.recommendations) ? data.recommendations : []
        setConnections(recs)
        setConnectionSummary(data?.summary ?? '')
      } else {
        setDiscoverError(result.error ?? 'Failed to find connections. Please try again.')
      }
    } catch {
      setDiscoverError('Network error. Please check your connection and try again.')
    } finally {
      setDiscoverLoading(false)
      setActiveAgentId(null)
    }
  }, [selectedInterests])

  const handleHelpWrite = useCallback(async () => {
    setCreateLoading(true)
    setCreateError(null)
    setActiveAgentId(AGENT_CREATIVE)
    try {
      const context = postBody ? `Here is my draft so far: ${postBody}` : 'I need help getting started.'
      const message = `Help me write a ${postType} community post. ${postTitle ? `The title idea is: "${postTitle}".` : ''} ${context}`
      const result = await callAIAgent(message, AGENT_CREATIVE)
      if (result.success) {
        const data = parseAgentResult(result)
        if (data?.title) setPostTitle(data.title)
        if (data?.body) setPostBody(data.body)
        const tags = Array.isArray(data?.suggested_tags) ? data.suggested_tags : []
        setSuggestedTags(tags)
        setWritingTips(data?.writing_tips ?? '')
      } else {
        setCreateError(result.error ?? 'Failed to get writing assistance. Please try again.')
      }
    } catch {
      setCreateError('Network error. Please check your connection and try again.')
    } finally {
      setCreateLoading(false)
      setActiveAgentId(null)
    }
  }, [postType, postTitle, postBody])

  const handleImpactSummary = useCallback(async () => {
    setImpactLoading(true)
    setImpactError(null)
    setActiveAgentId(AGENT_IMPACT)
    try {
      const message = `Generate an impact summary for user Alex Rivera who has: 42 connections, 1280 contribution points, 8 badges earned, 12-day active streak, 15 community posts, and is active in Technology, Mentorship, and Sustainability interest areas.`
      const result = await callAIAgent(message, AGENT_IMPACT)
      if (result.success) {
        const data = parseAgentResult(result)
        if (data) {
          setImpactData({
            narrative_summary: data.narrative_summary ?? '',
            key_achievements: Array.isArray(data.key_achievements) ? data.key_achievements : [],
            engagement_highlights: data.engagement_highlights ?? '',
            community_impact: data.community_impact ?? '',
            growth_suggestions: Array.isArray(data.growth_suggestions) ? data.growth_suggestions : [],
            impact_score: typeof data.impact_score === 'number' ? data.impact_score : 0,
          })
        }
      } else {
        setImpactError(result.error ?? 'Failed to generate impact summary. Please try again.')
      }
    } catch {
      setImpactError('Network error. Please check your connection and try again.')
    } finally {
      setImpactLoading(false)
      setActiveAgentId(null)
    }
  }, [])

  const handlePublish = useCallback(() => {
    if (!postTitle.trim() || !postBody.trim()) return
    setPublishSuccess(true)
    setTimeout(() => setPublishSuccess(false), 4000)
  }, [postTitle, postBody])

  const toggleInterest = useCallback((tag: string) => {
    setSelectedInterests(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])
  }, [])

  const toggleSavedConnection = useCallback((name: string) => {
    setSavedConnections(prev => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }, [])

  // ---- Render helpers ----
  const currentView = showRecognition ? 'recognition' : activeTab

  // ============ HEADER ============
  function Header() {
    return (
      <header className="sticky top-0 z-50 glass-card border-b border-border">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
              <FiCompass className="w-4 h-4 text-primary-foreground" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight text-foreground">Inspired Compass</h1>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <span className="text-xs text-muted-foreground font-medium">Sample Data</span>
              <button
                role="switch"
                aria-checked={sampleData}
                onClick={() => setSampleData(prev => !prev)}
                className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${sampleData ? 'bg-primary' : 'bg-muted'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${sampleData ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </label>
            <button className="relative p-2 rounded-full hover:bg-secondary transition-colors duration-200">
              <FiBell className="w-5 h-5 text-muted-foreground" />
              {notifCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center">{notifCount}</span>
              )}
            </button>
          </div>
        </div>
      </header>
    )
  }

  // ============ BOTTOM NAV ============
  function BottomNav() {
    const tabs: { id: TabId; icon: React.ReactNode; label: string }[] = [
      { id: 'home', icon: <FiHome className="w-5 h-5" />, label: 'Home' },
      { id: 'discover', icon: <FiCompass className="w-5 h-5" />, label: 'Discover' },
      { id: 'create', icon: <FiEdit className="w-5 h-5" />, label: 'Create' },
      { id: 'profile', icon: <FiUser className="w-5 h-5" />, label: 'Profile' },
    ]
    return (
      <nav className="fixed bottom-0 left-0 right-0 z-50 glass-card border-t border-border">
        <div className="max-w-2xl mx-auto px-4 py-2 flex justify-around">
          {tabs.map(tab => {
            const isActive = !showRecognition && activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setShowRecognition(false) }}
                className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition-all duration-200 ${isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {tab.icon}
                <span className="text-[10px] font-medium">{tab.label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    )
  }

  // ============ HOME SCREEN ============
  function HomeScreen() {
    return (
      <div className="space-y-6">
        {/* Welcome */}
        <div className="glass-card rounded-xl p-6">
          <h2 className="text-xl font-semibold tracking-tight mb-1">Welcome back, Explorer!</h2>
          <p className="text-sm text-muted-foreground">Your community is thriving. Here is what is happening today.</p>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Connections', value: '42', icon: <FiUsers className="w-4 h-4" /> },
            { label: 'Points', value: '1,280', icon: <FiTrendingUp className="w-4 h-4" /> },
            { label: 'Badges', value: '8', icon: <FiAward className="w-4 h-4" /> },
          ].map(stat => (
            <div key={stat.label} className="glass-card rounded-xl p-4 text-center">
              <div className="flex items-center justify-center gap-1.5 text-primary mb-1">
                {stat.icon}
              </div>
              <div className="text-xl font-bold text-foreground">{stat.value}</div>
              <div className="text-[11px] text-muted-foreground font-medium">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Activity Feed */}
        <div>
          <h3 className="text-base font-semibold tracking-tight mb-3 px-1">Community Feed</h3>
          <div className="space-y-3">
            {MOCK_FEED.map(post => (
              <div key={post.id} className="glass-card rounded-xl p-4 transition-all duration-200 hover:shadow-md">
                <div className="flex items-start gap-3">
                  <Avatar name={post.author} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-semibold text-foreground">{post.author}</span>
                      <span className="text-[11px] text-muted-foreground">{post.timeAgo}</span>
                    </div>
                    <p className="text-sm text-foreground leading-relaxed mb-2">{post.text}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-secondary text-secondary-foreground font-medium">{post.category}</span>
                      <div className="flex items-center gap-3 text-muted-foreground text-xs">
                        <span className="flex items-center gap-1"><FiThumbsUp className="w-3.5 h-3.5" /> {post.likes}</span>
                        <span className="flex items-center gap-1"><FiMessageCircle className="w-3.5 h-3.5" /> {post.comments}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FAB */}
        <button
          onClick={() => setActiveTab('create')}
          className="fixed bottom-20 right-4 md:right-8 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/25 flex items-center justify-center transition-all duration-200 hover:scale-105 hover:shadow-xl z-40"
        >
          <FiPlusCircle className="w-6 h-6" />
        </button>
      </div>
    )
  }

  // ============ DISCOVER SCREEN ============
  function DiscoverScreen() {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold tracking-tight mb-1">Discover Connections</h2>
          <p className="text-sm text-muted-foreground">Select your interests and find people who share your passions.</p>
        </div>

        {/* Interest Tags */}
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">Interests</p>
          <div className="flex flex-wrap gap-2">
            {INTEREST_TAGS.map(tag => {
              const selected = selectedInterests.includes(tag)
              return (
                <button
                  key={tag}
                  onClick={() => toggleInterest(tag)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${selected ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-secondary text-secondary-foreground hover:bg-muted'}`}
                >
                  {tag}
                </button>
              )
            })}
          </div>
        </div>

        {/* Find Button */}
        <button
          onClick={handleFindConnections}
          disabled={discoverLoading || selectedInterests.length === 0}
          className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm transition-all duration-200 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {discoverLoading ? (
            <><FiRefreshCw className="w-4 h-4 animate-spin" /> Finding Connections...</>
          ) : (
            <><FiCompass className="w-4 h-4" /> Find Connections</>
          )}
        </button>

        {/* Error */}
        {discoverError && (
          <InlineAlert type="error" message={discoverError} onRetry={handleFindConnections} />
        )}

        {/* Loading skeletons */}
        {discoverLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {/* Summary */}
        {!discoverLoading && connectionSummary && (
          <div className="glass-card rounded-xl p-4">
            <p className="text-sm text-foreground">{renderMarkdown(connectionSummary)}</p>
          </div>
        )}

        {/* Results */}
        {!discoverLoading && connections.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {connections.map((rec, idx) => (
              <div key={idx} className="glass-card rounded-xl p-5 space-y-3 transition-all duration-200 hover:shadow-md">
                <div className="flex items-start gap-3">
                  <Avatar name={rec.name ?? 'Unknown'} size="lg" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-foreground text-sm">{rec.name ?? 'Unknown'}</h4>
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-xs font-bold text-primary">{typeof rec.match_score === 'number' ? rec.match_score : 0}%</span>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{rec.bio ?? ''}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Array.isArray(rec.shared_interests) && rec.shared_interests.map((interest, ii) => (
                    <span key={ii} className="text-[11px] px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground font-medium">{interest}</span>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{rec.match_reason ?? ''}</p>
                {rec.suggested_action && (
                  <p className="text-xs text-primary font-medium">{rec.suggested_action}</p>
                )}
                <div className="flex gap-2 pt-1">
                  <button className="flex-1 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold transition-all duration-200 hover:opacity-90">
                    Connect
                  </button>
                  <button
                    onClick={() => toggleSavedConnection(rec.name ?? '')}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-all duration-200 ${savedConnections.has(rec.name ?? '') ? 'bg-primary/10 border-primary text-primary' : 'border-border text-foreground hover:bg-secondary'}`}
                  >
                    <FiBookmark className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!discoverLoading && connections.length === 0 && !discoverError && (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4">
              <FiCompass className="w-7 h-7 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground max-w-xs mx-auto">Update your interests and click Find Connections to discover your community!</p>
          </div>
        )}
      </div>
    )
  }

  // ============ CREATE SCREEN ============
  function CreateScreen() {
    const postTypes = [
      { id: 'Creative', icon: <FiPenTool className="w-4 h-4" />, label: 'Creative' },
      { id: 'Project', icon: <FiFolder className="w-4 h-4" />, label: 'Project' },
      { id: 'Mentorship', icon: <FiHeart className="w-4 h-4" />, label: 'Mentorship' },
      { id: 'Support', icon: <FiHelpCircle className="w-4 h-4" />, label: 'Support' },
    ]

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold tracking-tight mb-1">Create a Post</h2>
          <p className="text-sm text-muted-foreground">Share your ideas, projects, or offer mentorship to the community.</p>
        </div>

        {/* Post Type Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {postTypes.map(pt => (
            <button
              key={pt.id}
              onClick={() => setPostType(pt.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-200 ${postType === pt.id ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-secondary text-secondary-foreground hover:bg-muted'}`}
            >
              {pt.icon}
              {pt.label}
            </button>
          ))}
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Title</label>
          <input
            type="text"
            value={postTitle}
            onChange={(e) => setPostTitle(e.target.value)}
            placeholder="Give your post a compelling title..."
            className="w-full px-4 py-3 rounded-xl bg-card border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all duration-200"
          />
        </div>

        {/* Body */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Body</label>
          <textarea
            value={postBody}
            onChange={(e) => setPostBody(e.target.value)}
            placeholder="Write your thoughts, share your story, or describe your project..."
            rows={6}
            className="w-full px-4 py-3 rounded-xl bg-card border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all duration-200 resize-y"
          />
        </div>

        {/* Help Me Write Button */}
        <button
          onClick={handleHelpWrite}
          disabled={createLoading}
          className="w-full py-3 rounded-xl border border-border text-foreground font-semibold text-sm transition-all duration-200 hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {createLoading ? (
            <><FiRefreshCw className="w-4 h-4 animate-spin" /> Writing...</>
          ) : (
            <><FiPenTool className="w-4 h-4" /> Help Me Write</>
          )}
        </button>

        {/* Error */}
        {createError && (
          <InlineAlert type="error" message={createError} onRetry={handleHelpWrite} />
        )}

        {/* Suggested Tags */}
        {suggestedTags.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Suggested Tags</p>
            <div className="flex flex-wrap gap-2">
              {suggestedTags.map((tag, i) => (
                <span key={i} className="text-xs px-3 py-1 rounded-full bg-primary/10 text-primary font-medium">{tag}</span>
              ))}
            </div>
          </div>
        )}

        {/* Writing Tips */}
        {writingTips && (
          <div className="glass-card rounded-xl p-4 border border-primary/10">
            <div className="flex items-start gap-2">
              <FiStar className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-foreground mb-1">Writing Tip</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{writingTips}</p>
              </div>
            </div>
          </div>
        )}

        {/* Publish Button */}
        <button
          onClick={handlePublish}
          disabled={!postTitle.trim() || !postBody.trim()}
          className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm transition-all duration-200 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          <FiShare2 className="w-4 h-4" /> Publish
        </button>

        {/* Publish Success */}
        {publishSuccess && (
          <InlineAlert type="success" message="Your post has been published to the community!" />
        )}
      </div>
    )
  }

  // ============ RECOGNITION SCREEN ============
  function RecognitionScreen() {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight mb-1">Recognition</h2>
            <p className="text-sm text-muted-foreground">Your achievements and community impact.</p>
          </div>
          <button onClick={() => setShowRecognition(false)} className="text-xs font-medium text-primary hover:opacity-80 transition-opacity">
            Back to Profile
          </button>
        </div>

        {/* Badge Showcase */}
        <div>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">Badges Earned</p>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {MOCK_BADGES.map(badge => (
              <div key={badge.id} className="glass-card rounded-xl p-3 flex flex-col items-center gap-1.5 min-w-[100px] transition-all duration-200 hover:shadow-md">
                <div className={`w-10 h-10 rounded-full ${badge.color} flex items-center justify-center`}>
                  {badge.icon}
                </div>
                <span className="text-[11px] font-semibold text-foreground text-center leading-tight">{badge.label}</span>
                <span className="text-[10px] text-muted-foreground">{badge.earned}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Total Points', value: '1,280', icon: <FiTrendingUp className="w-4 h-4" /> },
            { label: 'Community Rank', value: '#47', icon: <FiAward className="w-4 h-4" /> },
            { label: 'Active Streak', value: '12 days', icon: <FiZap className="w-4 h-4" /> },
          ].map(stat => (
            <div key={stat.label} className="glass-card rounded-xl p-4 text-center">
              <div className="flex items-center justify-center gap-1.5 text-primary mb-1">{stat.icon}</div>
              <div className="text-lg font-bold text-foreground">{stat.value}</div>
              <div className="text-[11px] text-muted-foreground font-medium">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Impact Summary Button */}
        <button
          onClick={handleImpactSummary}
          disabled={impactLoading}
          className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm transition-all duration-200 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {impactLoading ? (
            <><FiRefreshCw className="w-4 h-4 animate-spin" /> Generating Insights...</>
          ) : (
            <><FiTarget className="w-4 h-4" /> My Impact Summary</>
          )}
        </button>

        {/* Impact Error */}
        {impactError && (
          <InlineAlert type="error" message={impactError} onRetry={handleImpactSummary} />
        )}

        {/* Impact Loading */}
        {impactLoading && <SkeletonImpact />}

        {/* Impact Results */}
        {!impactLoading && impactData && (
          <div className="space-y-4">
            {/* Score + Summary */}
            <div className="glass-card rounded-xl p-5">
              <div className="flex items-start gap-5">
                <ScoreRing score={impactData.impact_score} />
                <div className="flex-1">
                  <h4 className="font-semibold text-foreground mb-1">Impact Score</h4>
                  <p className="text-xs text-muted-foreground">Your overall community contribution level</p>
                </div>
              </div>
            </div>

            {/* Narrative Summary */}
            {impactData.narrative_summary && (
              <div className="glass-card rounded-xl p-5">
                <h4 className="text-sm font-semibold text-foreground mb-2">Summary</h4>
                {renderMarkdown(impactData.narrative_summary)}
              </div>
            )}

            {/* Key Achievements */}
            {Array.isArray(impactData.key_achievements) && impactData.key_achievements.length > 0 && (
              <div className="glass-card rounded-xl p-5">
                <h4 className="text-sm font-semibold text-foreground mb-3">Key Achievements</h4>
                <ul className="space-y-2">
                  {impactData.key_achievements.map((ach, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                      <FiCheck className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                      <span>{ach}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Engagement Highlights */}
            {impactData.engagement_highlights && (
              <div className="glass-card rounded-xl p-5">
                <h4 className="text-sm font-semibold text-foreground mb-2">Engagement Highlights</h4>
                {renderMarkdown(impactData.engagement_highlights)}
              </div>
            )}

            {/* Community Impact */}
            {impactData.community_impact && (
              <div className="glass-card rounded-xl p-5">
                <h4 className="text-sm font-semibold text-foreground mb-2">Community Impact</h4>
                {renderMarkdown(impactData.community_impact)}
              </div>
            )}

            {/* Growth Suggestions */}
            {Array.isArray(impactData.growth_suggestions) && impactData.growth_suggestions.length > 0 && (
              <div className="glass-card rounded-xl p-5">
                <h4 className="text-sm font-semibold text-foreground mb-3">Growth Suggestions</h4>
                <ul className="space-y-2">
                  {impactData.growth_suggestions.map((sug, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                      <FiStar className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                      <span>{sug}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Share to Profile */}
            <button
              onClick={() => { setShareSuccess(true); setTimeout(() => setShareSuccess(false), 3000) }}
              className="w-full py-3 rounded-xl border border-border text-foreground font-semibold text-sm transition-all duration-200 hover:bg-secondary flex items-center justify-center gap-2"
            >
              <FiShare2 className="w-4 h-4" /> Share to Profile
            </button>
            {shareSuccess && (
              <InlineAlert type="success" message="Impact summary has been shared to your profile!" />
            )}
          </div>
        )}

        {/* Leaderboard */}
        <div className="glass-card rounded-xl overflow-hidden">
          <button
            onClick={() => setShowLeaderboard(prev => !prev)}
            className="w-full px-5 py-4 flex items-center justify-between text-sm font-semibold text-foreground hover:bg-secondary/50 transition-colors duration-200"
          >
            <span className="flex items-center gap-2"><FiTrendingUp className="w-4 h-4 text-primary" /> Community Leaderboard</span>
            {showLeaderboard ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />}
          </button>
          {showLeaderboard && (
            <div className="px-5 pb-4 space-y-2">
              {MOCK_LEADERBOARD.map(entry => (
                <div key={entry.rank} className="flex items-center gap-3 py-2">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${entry.rank <= 3 ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}>{entry.rank}</span>
                  <Avatar name={entry.name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium text-foreground">{entry.name}</span>
                    <span className="text-[11px] text-muted-foreground ml-2">{entry.badge}</span>
                  </div>
                  <span className="text-sm font-semibold text-primary">{entry.points.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  // ============ PROFILE SCREEN ============
  function ProfileScreen() {
    return (
      <div className="space-y-6">
        {/* Profile Header */}
        <div className="glass-card rounded-xl p-6 text-center">
          <Avatar name="Alex Rivera" size="xl" />
          <h2 className="text-xl font-semibold tracking-tight mt-3">Alex Rivera</h2>
          <p className="text-sm text-muted-foreground mt-1">Community Explorer</p>
          <div className="flex justify-center gap-6 mt-4 text-center">
            <div><div className="text-lg font-bold text-foreground">42</div><div className="text-[11px] text-muted-foreground">Connections</div></div>
            <div><div className="text-lg font-bold text-foreground">15</div><div className="text-[11px] text-muted-foreground">Posts</div></div>
            <div><div className="text-lg font-bold text-foreground">8</div><div className="text-[11px] text-muted-foreground">Badges</div></div>
          </div>
        </div>

        {/* Recognition Link */}
        <button
          onClick={() => setShowRecognition(true)}
          className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm transition-all duration-200 hover:opacity-90 flex items-center justify-center gap-2"
        >
          <FiAward className="w-4 h-4" /> View Recognition Dashboard
        </button>

        {/* Sub Tabs */}
        <div className="flex gap-1 bg-secondary rounded-xl p-1">
          {([
            { id: 'about' as ProfileSub, label: 'About' },
            { id: 'privacy' as ProfileSub, label: 'Privacy' },
            { id: 'data' as ProfileSub, label: 'Data Usage' },
          ]).map(tab => (
            <button
              key={tab.id}
              onClick={() => setProfileSub(tab.id)}
              className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${profileSub === tab.id ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* About Tab */}
        {profileSub === 'about' && (
          <div className="space-y-5">
            <div className="glass-card rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-foreground">Bio</h4>
                <button onClick={() => setEditingProfile(prev => !prev)} className="text-xs text-primary font-medium hover:opacity-80 transition-opacity flex items-center gap-1">
                  <FiEdit className="w-3 h-3" /> {editingProfile ? 'Done' : 'Edit'}
                </button>
              </div>
              {editingProfile ? (
                <textarea
                  value={profileBio}
                  onChange={(e) => setProfileBio(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 rounded-xl bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all duration-200 resize-y"
                />
              ) : (
                <p className="text-sm text-muted-foreground leading-relaxed">{profileBio}</p>
              )}
            </div>

            <div className="glass-card rounded-xl p-5 space-y-3">
              <h4 className="text-sm font-semibold text-foreground">Interests</h4>
              <div className="flex flex-wrap gap-2">
                {profileInterests.map((interest, i) => (
                  <span key={i} className="text-xs px-3 py-1 rounded-full bg-primary/10 text-primary font-medium">{interest}</span>
                ))}
              </div>
            </div>

            <div className="glass-card rounded-xl p-5 space-y-3">
              <h4 className="text-sm font-semibold text-foreground">Skills</h4>
              <div className="flex flex-wrap gap-2">
                {profileSkills.map((skill, i) => (
                  <span key={i} className="text-xs px-3 py-1 rounded-full bg-secondary text-secondary-foreground font-medium">{skill}</span>
                ))}
              </div>
            </div>

            <div className="glass-card rounded-xl p-5 space-y-3">
              <h4 className="text-sm font-semibold text-foreground">Goals</h4>
              {editingProfile ? (
                <textarea
                  value={profileGoals}
                  onChange={(e) => setProfileGoals(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all duration-200 resize-y"
                />
              ) : (
                <p className="text-sm text-muted-foreground leading-relaxed">{profileGoals}</p>
              )}
            </div>
          </div>
        )}

        {/* Privacy Tab */}
        {profileSub === 'privacy' && (
          <div className="space-y-4">
            {[
              { label: 'Profile Visibility', desc: 'Allow community members to view your full profile', value: privacyVisible, setter: setPrivacyVisible, icon: <FiEye className="w-4 h-4" /> },
              { label: 'Connection Requests', desc: 'Receive connection requests from other members', value: privacyConnections, setter: setPrivacyConnections, icon: <FiUsers className="w-4 h-4" /> },
              { label: 'Activity Feed Opt-in', desc: 'Show your activity in the community feed', value: privacyFeed, setter: setPrivacyFeed, icon: <FiActivity className="w-4 h-4" /> },
            ].map((item) => (
              <div key={item.label} className="glass-card rounded-xl p-4 flex items-center gap-4">
                <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-primary flex-shrink-0">
                  {item.icon}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-foreground">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <button
                  role="switch"
                  aria-checked={item.value}
                  onClick={() => item.setter(!item.value)}
                  className={`relative w-11 h-6 rounded-full transition-colors duration-200 flex-shrink-0 ${item.value ? 'bg-primary' : 'bg-muted'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${item.value ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Data Usage Tab */}
        {profileSub === 'data' && (
          <div className="space-y-4">
            <div className="glass-card rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2 text-foreground">
                <FiShield className="w-5 h-5 text-primary" />
                <h4 className="text-sm font-semibold">Data Transparency</h4>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Inspired Compass is committed to your privacy. Here is how your data is used within the platform.
              </p>
            </div>

            {[
              { icon: <FiDatabase className="w-4 h-4" />, title: 'Profile Data', desc: 'Your profile information is used to match you with relevant connections and content. It is never sold to third parties.' },
              { icon: <FiActivity className="w-4 h-4" />, title: 'Activity Data', desc: 'Engagement metrics help us personalize your feed and improve community features. Data is aggregated and anonymized for analytics.' },
              { icon: <FiLock className="w-4 h-4" />, title: 'AI Processing', desc: 'When you use AI-powered features (Discover, Create, Impact), your input is processed to generate results. Conversations are not stored beyond your session.' },
              { icon: <FiGlobe className="w-4 h-4" />, title: 'Content Sharing', desc: 'Posts you publish are visible to the community. You can delete your content at any time. Drafts remain private until published.' },
            ].map((item, i) => (
              <div key={i} className="glass-card rounded-xl p-4 flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-primary flex-shrink-0 mt-0.5">{item.icon}</div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{item.title}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed mt-1">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  // ============ AGENT STATUS ============
  function AgentStatus() {
    const agents = [
      { id: AGENT_CONNECTION, name: 'Connection Discovery', purpose: 'Finds compatible community members' },
      { id: AGENT_CREATIVE, name: 'Creative Assistant', purpose: 'Helps draft community posts' },
      { id: AGENT_IMPACT, name: 'Impact Insights', purpose: 'Generates contribution reports' },
    ]
    return (
      <div className="glass-card rounded-xl p-4 mt-6">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">AI Agents</p>
        <div className="space-y-2">
          {agents.map(agent => (
            <div key={agent.id} className="flex items-center gap-3">
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-green-400 animate-pulse' : 'bg-muted-foreground/30'}`} />
              <div className="flex-1 min-w-0">
                <span className="text-xs font-semibold text-foreground">{agent.name}</span>
                <span className="text-[11px] text-muted-foreground ml-2">{agent.purpose}</span>
              </div>
              {activeAgentId === agent.id && (
                <span className="text-[10px] text-primary font-medium">Active</span>
              )}
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ============ MAIN RENDER ============
  return (
    <ErrorBoundary>
      <div className="min-h-screen gradient-bg font-sans">
        <Header />
        <main className="max-w-2xl mx-auto px-4 py-6 pb-24">
          {currentView === 'home' && <HomeScreen />}
          {currentView === 'discover' && <DiscoverScreen />}
          {currentView === 'create' && <CreateScreen />}
          {currentView === 'profile' && <ProfileScreen />}
          {currentView === 'recognition' && <RecognitionScreen />}
          <AgentStatus />
        </main>
        <BottomNav />
      </div>
    </ErrorBoundary>
  )
}
