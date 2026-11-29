with open('src/App.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

old = """        if (url.includes('access_token') || url.includes('type=signup') || url.includes('type=recovery')) {
          // Supabase auth callback
          const params = new URLSearchParams(url.split('#')[1] || url.split('?')[1] || '')
          const accessToken = params.get('access_token')
          const refreshToken = params.get('refresh_token')
          const type = params.get('type')
          if (accessToken) {"""

new = """        const hashPart = url.includes('#') ? url.split('#')[1] : ''
        const queryPart = url.includes('?') ? url.split('?')[1] : ''
        const params = new URLSearchParams(hashPart || queryPart)
        const accessToken = params.get('access_token')
        const refreshToken = params.get('refresh_token')
        const type = params.get('type')
        const isRecovery = type === 'recovery' || url.includes('type=recovery') || url.includes('reset-password')
        const isSignup = type === 'signup' || url.includes('type=signup') || url.includes('type=email') || url.includes('confirm')

        if (accessToken || url.includes('oryn://')) {
          if (accessToken) {
            try {
              const supabase = await import('./supabase.js')
              const client = supabase.getSupabase()
              if (client) {
                await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
                const session = await supabase.getSession()
                if (session?.user) {
                  const profile = await supabase.getProfile(session.user.id)
                  setAccount({ user: session.user, session, profile })
                  safeSetItem('account', JSON.stringify({ user: session.user, session, profile }))
                  if (profile) saveProfile({ name: profile.display_name || profile.username, photo: profile.avatar_url })
                  if (isRecovery) {
                    setShowResetPassword(true)
                    flash('Enter your new password')
                  } else {
                    flash('Email confirmed! Welcome ' + (profile?.display_name || profile?.username))
                  }
                }
              }
            } catch (e) {
              flash('Auth callback failed: ' + (e?.message || ''))
              if (isRecovery) setShowResetPassword(true)
            }
          } else if (isRecovery) {
            setShowResetPassword(true)
            flash('Enter your new password')
          }
        }"""

assert old in content, 'old not found'
content = content.replace(old, new)

with open('src/App.jsx', 'w', encoding='utf-8') as f:
    f.write(content)
print('done')
"""

with open('fix_dl.py', 'w', encoding='utf-8') as f:
    f.write(script)
print('script written')
