import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2.95.0";
import {createPanelAdminHandler} from './handler.mjs';
const keys=JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}');
const secrets=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}');
Deno.serve(createPanelAdminHandler({createClient,url:Deno.env.get('SUPABASE_URL'),key:keys.default||Deno.env.get('SUPABASE_ANON_KEY'),secret:secrets.default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}));
