import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
    const response = NextResponse.next({
        request: {
            headers: request.headers,
        },
    })

    // Robust environment variable resolution
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || 'https://ropwebyycwvsvdrbgnpn.supabase.co'
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJvcHdlYnl5Y3d2c3ZkcmJnbnBuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIwMTMxNDYsImV4cCI6MjA4NzU4OTE0Nn0.5VjxWZIed4027LDggBLk63xujPPuXpxoSbva2pkI5V8'

    // Final safety check for valid URL format
    if (!supabaseUrl.startsWith('http')) {
        return response
    }

    try {
        const supabase = createServerClient(
            supabaseUrl,
            supabaseKey,
            {
                cookies: {
                    get(name: string) {
                        return request.cookies.get(name)?.value
                    },
                    set(name: string, value: string, options: CookieOptions) {
                        request.cookies.set({ name, value, ...options })
                        response.cookies.set({ name, value, ...options })
                    },
                    remove(name: string, options: CookieOptions) {
                        request.cookies.set({ name, value: '', ...options })
                        response.cookies.set({ name, value: '', ...options })
                    },
                },
            }
        )

        // Check for local development demo bypass cookie
        const demoRole = request.cookies.get('demo_user_role')?.value

        const path = request.nextUrl.pathname
        const isAuthPage = path.startsWith('/login')
        const isAdminPage = path.startsWith('/admin')
        const isTeamPage = path.startsWith('/team')
        const isUserPage = path.startsWith('/dashboard') || path.startsWith('/new-ticket')

        if (demoRole) {
            if (isAuthPage) {
                const target = (demoRole === 'head_it' || demoRole === 'it_support') ? '/admin/assets' : '/dashboard/asset'
                return NextResponse.redirect(new URL(target, request.url))
            }
            if (isAdminPage && demoRole !== 'head_it' && !(demoRole === 'it_support' && path.startsWith('/admin/assets'))) {
                return NextResponse.redirect(new URL('/dashboard/asset', request.url))
            }
            return response
        }

        // Refresh session and get user
        const { data: { user } } = await supabase.auth.getUser()

        // Redirect unauthenticated users to login
        if ((isAdminPage || isTeamPage || isUserPage) && !user) {
            const redirectResponse = NextResponse.redirect(new URL('/login', request.url))
            response.cookies.getAll().forEach(cookie => {
                redirectResponse.cookies.set(cookie.name, cookie.value, {
                    ...cookie,
                    sameSite: 'lax',
                    secure: process.env.NODE_ENV === 'production'
                })
            })
            return redirectResponse
        }

        // Redirect logged-in users from login page to their dashboard
        if (isAuthPage && user) {
            const { data: profile } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', user.id)
                .maybeSingle()

            let target = '/dashboard'
            if (profile?.role === 'head_it') target = '/admin'
            else if (profile?.role === 'it_support') target = '/admin/assets'
            else if (profile?.role === 'designer') target = '/team/design'

            const redirectResponse = NextResponse.redirect(new URL(target, request.url))
            response.cookies.getAll().forEach(cookie => {
                redirectResponse.cookies.set(cookie.name, cookie.value, {
                    ...cookie,
                    sameSite: 'lax',
                    secure: process.env.NODE_ENV === 'production'
                })
            })
            return redirectResponse
        }

        // Admin page: head_it allowed everywhere; it_support allowed on /admin/assets
        if (isAdminPage && user) {
            const { data: profile } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', user.id)
                .maybeSingle()

            const isHeadIt = profile?.role === 'head_it'
            const isItSupportOnAssets = profile?.role === 'it_support' && path.startsWith('/admin/assets')

            if (!isHeadIt && !isItSupportOnAssets) {
                let target = '/dashboard'
                if (profile?.role === 'it_support') target = '/admin/assets'
                else if (profile?.role === 'designer') target = '/team/design'
                const redirectResponse = NextResponse.redirect(new URL(target, request.url))
                response.cookies.getAll().forEach(cookie => {
                    redirectResponse.cookies.set(cookie.name, cookie.value, {
                        ...cookie,
                        sameSite: 'lax',
                        secure: process.env.NODE_ENV === 'production'
                    })
                })
                return redirectResponse
            }
        }

        // Redirect it_support from /dashboard root to /admin/assets
        if (path === '/dashboard' && user) {
            const { data: profile } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', user.id)
                .maybeSingle()

            if (profile?.role === 'it_support') {
                const redirectResponse = NextResponse.redirect(new URL('/admin/assets', request.url))
                response.cookies.getAll().forEach(cookie => {
                    redirectResponse.cookies.set(cookie.name, cookie.value, {
                        ...cookie,
                        sameSite: 'lax',
                        secure: process.env.NODE_ENV === 'production'
                    })
                })
                return redirectResponse
            }
        }

        // Team page: only matching team role allowed
        if (isTeamPage && user) {
            const { data: profile } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', user.id)
                .maybeSingle()

            if (path.startsWith('/team/design') && (!profile || profile.role !== 'designer')) {
                let target = '/dashboard'
                if (profile?.role === 'head_it') target = '/admin'
                const redirectResponse = NextResponse.redirect(new URL(target, request.url))
                response.cookies.getAll().forEach(cookie => {
                    redirectResponse.cookies.set(cookie.name, cookie.value, {
                        ...cookie,
                        sameSite: 'lax',
                        secure: process.env.NODE_ENV === 'production'
                    })
                })
                return redirectResponse
            }
        }

    } catch (err) {
        console.error('[Middleware Error]', err)
    }

    return response
}

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|auth/callback|api|$).*)',
    ],
}
