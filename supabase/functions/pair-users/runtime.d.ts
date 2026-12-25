declare module "https://esm.sh/@supabase/supabase-js@2" {
  export const createClient: typeof import("@supabase/supabase-js").createClient;
}

declare namespace Deno {
  function serve(handler: (request: Request) => Response | Promise<Response>): void;
  namespace env {
    function get(name: string): string | undefined;
  }
}
