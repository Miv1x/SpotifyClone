with open('src/supabase.js', 'r', encoding='utf-8') as f:
    content = f.read()

old = """export async function uploadAvatar(userId, file) {
  if (!supabase) throw new Error('Supabase not configured')
  
  // Ensure session is fresh
  const { data: { session }, error: sessionError } = await supabase.auth.getSession()
  if (sessionError || !session) throw new Error('Not authenticated. Please sign in again.')
  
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
}"""

new = """export async function uploadAvatar(userId, file) {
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
}"""

assert old in content, 'old not found'
content = content.replace(old, new)

with open('src/supabase.js', 'w', encoding='utf-8') as f:
    f.write(content)
print('done')
"""

with open('fix_upload.py', 'w', encoding='utf-8') as f:
    f.write(script)
print('script written')
