// Supabase client — handles auth, profiles, friends, jam sessions
// Config is loaded from supabaseConfig.js (gitignored)

import { createClient } from '@supabase/supabase-js'

let supabase = null

// Config is loaded synchronously via static import
import { SUPABASE_URL as CFG_URL, SUPABASE_ANON_KEY as CFG_KEY } from './supabaseConfig.js'

// Initialize Supabase client
function initSupabase() {
  let url = CFG_URL
  let key = CFG_KEY
  
  if (url && key && CFG_URL !== 'https://YOUR_PROJECT.supabase.co') {
    // In dev mode, use a custom fetch that routes through Vite proxy
    const customFetch = (input, init) => {
      if (import.meta.env.DEV && typeof input === 'string' && input.startsWith(CFG_URL)) {
        const proxiedUrl = input.replace(CFG_URL, '/supabase')
        return fetch(proxiedUrl, init)
      }
      return fetch(input, init)
    }
    return createClient(url, key, {
      global: { fetch: customFetch },
    })
  }
  // Check localStorage for config (user can set in app)
  try {
    const storedUrl = localStorage.getItem('supabaseUrl')
    const storedKey = localStorage.getItem('supabaseKey')
    if (storedUrl && storedKey) {
      return createClient(storedUrl, storedKey)
    }
  } catch (e) { /* ignore */ }
  return null
}
  // Check localStorage for config (user can set in app)
  try {
    const storedUrl = localStorage.getItem('supabaseUrl')
    const storedKey = localStorage.getItem('supabaseKey')
    if (storedUrl && storedKey) {
      return createClient(storedUrl, storedKey)
    }
  } catch (e) { /* ignore */ }
  return null
}

supabase = initSupabase()

export function isSupabaseConfigured() {
  return supabase !== null
}

export function getSupabase() {
  return supabase
}

// ---------- Auth ----------

export async function signUp(email, password, username, displayName) {
  if (!supabase) throw new Error('Supabase not configured')
  
  // Validate username (letters and numbers only)
  if (!/^[a-zA-Z0-9]+$/.test(username)) throw new Error('Username: letters and numbers only')
  if (username.length < 3) throw new Error('Username must be at least 3 characters')
  if (password.length < 8) throw new Error('Password must be at least 8 characters')
  if (!/[A-Z]/.test(password)) throw new Error('Password needs an uppercase letter')
  if (!/[a-z]/.test(password)) throw new Error('Password needs a lowercase letter')
  if (!/[0-9]/.test(password)) throw new Error('Password needs a number')
  
  // Check if username is taken
  const { data: existing } = await supabase
    .from('profiles')
    .select('id')
    .eq('username', username.toLowerCase())
    .single()
  if (existing) throw new Error('Username already taken')
  
  // Sign up with email/password (pass username in metadata for DB trigger)
  const { data, error } = await supabase.auth.signUp({ 
    email, 
    password,
    options: {
      data: {
        username: username.toLowerCase(),
        display_name: displayName || username,
      }
    }
  })
  if (error) throw error
  
  // Profile is auto-created by database trigger
  // Wait a moment for trigger to complete
  await new Promise(r => setTimeout(r, 1000))
  
  const profile = await getProfile(data.user.id)
  return { user: data.user, session: data.session, profile }
}

export async function signIn(identifier, password) {
  if (!supabase) throw new Error('Supabase not configured')
  // Try as email first, then as username
  let email = identifier
  if (!identifier.includes('@')) {
    // It's a username, look up email
    const { data: profile } = await supabase
      .from('profiles')
      .select('email')
      .eq('username', identifier.toLowerCase())
      .single()
    if (!profile?.email) throw new Error('Username not found')
    email = profile.email
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  return { user: data.user, session: data.session }
}

export async function signInWithUsername(username, password) {
  if (!supabase) throw new Error('Supabase not configured')
  // Look up email by username
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('email')
    .eq('username', username.toLowerCase())
    .single()
  if (error || !profile || !profile.email) throw new Error('Username not found')
  
  // Sign in with email + password
  const { data, error: signInError } = await supabase.auth.signInWithPassword({
    email: profile.email,
    password,
  })
  if (signInError) throw signInError
  return { user: data.user, session: data.session }
}

export async function signOut() {
  if (!supabase) return
  await supabase.auth.signOut()
}

export async function getSession() {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session
}

export async function onAuthStateChange(callback) {
  if (!supabase) return () => {}
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session)
  })
  return () => data.subscription.unsubscribe()
}

// ---------- Profile ----------

export async function getProfile(userId) {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()
  if (error) return null
  return data
}

export async function changeUsername(userId, newUsername) {
  if (!supabase) return null
  if (!/^[a-zA-Z0-9]+$/.test(newUsername)) throw new Error('Username: letters and numbers only')
  if (newUsername.length < 3) throw new Error('Username must be at least 3 characters')
  
  // Check if taken
  const { data: existing } = await supabase
    .from('profiles')
    .select('id')
    .eq('username', newUsername.toLowerCase())
    .single()
  if (existing && existing.id !== userId) throw new Error('Username already taken')
  
  // Check change limit via RPC
  const { data: canChange } = await supabase.rpc('can_change_username', { user_id: userId })
  if (canChange === false) throw new Error('Username can only be changed 2 times per month')
  
  // Update username + tracking
  const { data, error } = await supabase
    .from('profiles')
    .update({
      username: newUsername.toLowerCase(),
      username_changed_at: new Date().toISOString(),
      username_change_count: (await supabase.from('profiles').select('username_change_count').eq('id', userId).single()).data?.username_change_count + 1 || 1,
    })
    .eq('id', userId)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateProfile(userId, updates) {
  if (!supabase) return null
  
  // Ensure session is active
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Not authenticated. Please sign in again.')
  
  // If username is being changed, check limit
  if (updates.username) {
    const { data: canChange } = await supabase.rpc('can_change_username', { user_id: userId })
    if (canChange === false) throw new Error('Username can only be changed 2 times per month')
  }
  
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single()
  if (error) throw new Error('Profile update failed: ' + error.message)
  return data
}

export async function searchUsers(query) {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, display_name, avatar_url, short_id')
    .or(`username.ilike.%${query}%,short_id.eq.${query}`)
    .limit(20)
  if (error) return []
  return data || []
}

// ---------- Friends ----------

export async function sendFriendRequest(senderId, receiverId) {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('friend_requests')
    .insert({ sender_id: senderId, receiver_id: receiverId, status: 'pending' })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function getFriendRequests(userId) {
  if (!supabase) return { received: [], sent: [] }
  const { data: received } = await supabase
    .from('friend_requests')
    .select('*, sender:profiles!sender_id(username, display_name, avatar_url, short_id)')
    .eq('receiver_id', userId)
    .eq('status', 'pending')
  const { data: sent } = await supabase
    .from('friend_requests')
    .select('*, receiver:profiles!receiver_id(username, display_name, avatar_url, short_id)')
    .eq('sender_id', userId)
    .eq('status', 'pending')
  return { received: received || [], sent: sent || [] }
}

export async function acceptFriendRequest(requestId) {
  if (!supabase) return null
  // Get the request
  const { data: req } = await supabase
    .from('friend_requests')
    .select('*')
    .eq('id', requestId)
    .single()
  if (!req) throw new Error('Request not found')
  
  // Update request status
  await supabase.from('friend_requests').update({ status: 'accepted' }).eq('id', requestId)
  
  // Create friendship (canonical order: smaller UUID first)
  const [a, b] = [req.sender_id, req.receiver_id].sort()
  await supabase.from('friendships').insert({ user_a: a, user_b: b })
  return true
}

export async function rejectFriendRequest(requestId) {
  if (!supabase) return null
  await supabase.from('friend_requests').update({ status: 'rejected' }).eq('id', requestId)
  return true
}

export async function getFriends(userId) {
  if (!supabase) return []
  const { data } = await supabase
    .from('friendships')
    .select('*')
    .or(`user_a.eq.${userId},user_b.eq.${userId}`)
  if (!data) return []
  
  // Get friend profiles
  const friendIds = data.map(f => f.user_a === userId ? f.user_b : f.user_a)
  if (friendIds.length === 0) return []
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, username, display_name, avatar_url, short_id')
    .in('id', friendIds)
  return profiles || []
}

export async function removeFriend(userId, friendId) {
  if (!supabase) return null
  const [a, b] = [userId, friendId].sort()
  await supabase.from('friendships').delete().eq('user_a', a).eq('user_b', b)
  return true
}

// ---------- Jam ----------

export async function createJamSession(hostId, sessionCode) {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('jam_sessions')
    .insert({ host_id: hostId, session_code: sessionCode, status: 'active' })
    .select()
    .single()
  if (error) throw error
  // Add host as participant
  await supabase.from('jam_participants').insert({ jam_id: data.id, user_id: hostId, status: 'joined' })
  return data
}

export async function joinJamSession(sessionCode, userId) {
  if (!supabase) return null
  const { data: session } = await supabase
    .from('jam_sessions')
    .select('*')
    .eq('session_code', sessionCode)
    .eq('status', 'active')
    .single()
  if (!session) throw new Error('Jam session not found or expired')
  await supabase.from('jam_participants').insert({ jam_id: session.id, user_id: userId, status: 'joined' })
  return session
}

export async function getJamParticipants(jamId) {
  if (!supabase) return []
  const { data } = await supabase
    .from('jam_participants')
    .select('*, user:profiles(id, username, display_name, avatar_url, short_id)')
    .eq('jam_id', jamId)
  return data || []
}

export async function endJamSession(jamId) {
  if (!supabase) return null
  await supabase.from('jam_sessions').update({ status: 'ended', ended_at: new Date().toISOString() }).eq('id', jamId)
  return true
}

// ---------- Storage ----------

export async function uploadAvatar(userId, file) {
  if (!supabase) throw new Error('Supabase not configured')
  
  // Ensure session is fresh
  const { data: { session }, error: sessionError } = await supabase.auth.getSession()
  if (sessionError || !session) throw new Error('Not authenticated. Please sign in again.')
  
  // Check if avatars bucket exists
  const { data: buckets, error: bucketError } = await supabase.storage.listBuckets()
  if (bucketError) throw new Error('Cannot list buckets: ' + bucketError.message)
  const avatarsBucket = buckets?.find(b => b.name === 'avatars')
  if (!avatarsBucket) {
    throw new Error('Bucket "avatars" not found. Create it in Supabase -> Storage -> New bucket -> "avatars" -> Public ON')
  }
  
  const filePath = `${userId}/avatar.jpg`
  
  // Remove old avatar first (ignore errors)
  try { await supabase.storage.from('avatars').remove([filePath]) } catch (e) {}
  
  const { data, error } = await supabase.storage.from('avatars').upload(filePath, file, { 
    upsert: true, 
    contentType: 'image/jpeg',
  })
  if (error) {
    throw new Error('Upload failed: ' + error.message)
  }
  
  const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(filePath)
  if (!urlData?.publicUrl) throw new Error('Could not get public URL')
  
  // Add cache buster to force refresh
  const url = urlData.publicUrl + '?t=' + Date.now()
  await updateProfile(userId, { avatar_url: url })
  return url
}

// ---------- Helpers ----------

async function generateShortId() {
  // Generate a 6-character unique ID
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let id = ''
  for (let i = 0; i < 6; i++) {
    id += chars[Math.floor(Math.random() * chars.length)]
  }
  return id
}

export async function resetPassword(email) {
  if (!supabase) throw new Error('Supabase not configured')
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: 'oryn://reset-password',
  })
  if (error) throw error
  return true
}
