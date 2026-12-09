import { createClient } from "@supabase/supabase-js";

let supabase;

export default async function auth(req, res, next) {
  const [scheme, token, ...extra] = (req.headers.authorization || '').split(' ');

  if (scheme !== 'Bearer' || !token || extra.length) {
    return res.status(401).json({
      message: "Please sign in to continue.",
    });
  }

  try {
    supabase ||= createClient(process.env.SUPABASE_URL, process.env.SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      return res.status(401).json({
        message: "Invalid or expired session.",
      });
    }

    req.userId = data.user.id;
    req.user = data.user;

    next();
  } catch {
    return res.status(401).json({
      message: "Authentication failed.",
    });
  }
}
