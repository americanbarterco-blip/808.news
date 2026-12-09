import { handleSeraphinaChat } from "./seraphina-chat.js";
// 808.news static asset worker. Uses the shared 423.rent Supabase project with 808-prefixed tables and dedicated 808 storage buckets; never place service-role keys in this public Worker config.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return new Response(JSON.stringify({
        ok: true,
        edition: "808",
        backendConfigured: Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY),
        assetsBindingConfigured: Boolean(env.ASSETS && typeof env.ASSETS.fetch === "function")
      }), {
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store"
        }
      });
    }

    // 808 edition APIs: Hawaii-only coverage. Provider credentials stay in Worker secrets.
    if (url.pathname === "/api/seraphina/chat") {
      const origin = request.headers.get("Origin");
      if (origin && origin !== url.origin) return new Response(JSON.stringify({error:"Origin not allowed."}), {status:403,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
      return handleSeraphinaChat(request, env);
    }
    if (url.pathname === "/api/traffic/weather") {
      if (request.method !== "GET") return new Response("Method Not Allowed", {status:405,headers:{Allow:"GET"}});
      try {
        const upstream = await fetch("https://api.weather.gov/alerts/active?area=HI", {
          headers:{Accept:"application/geo+json","User-Agent":"808.news Hawaii Traffic Center (https://808.news/traffic)"},
          signal:AbortSignal.timeout(9000)
        });
        if (!upstream.ok) return new Response(JSON.stringify({ok:false,error:"National Weather Service returned HTTP "+upstream.status}),{status:502,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
        const payload=await upstream.json();
        const alerts=(Array.isArray(payload.features)?payload.features:[]).map(feature=>{
          const p=feature&&feature.properties?feature.properties:{};
          return {id:String(feature.id||p.id||""),event:String(p.event||"Weather alert"),headline:String(p.headline||p.event||"Weather alert"),description:String(p.description||"").slice(0,900),severity:String(p.severity||"Unknown"),urgency:String(p.urgency||"Unknown"),area:String(p.areaDesc||"Hawaii"),effective:p.effective||p.onset||null,expires:p.expires||p.ends||null,url:String(p.web||feature.id||"https://www.weather.gov/hfo/")};
        });
        alerts.sort((a,b)=>({Extreme:0,Severe:1,Moderate:2,Minor:3,Unknown:4}[a.severity]??4)-({Extreme:0,Severe:1,Moderate:2,Minor:3,Unknown:4}[b.severity]??4));
        return new Response(JSON.stringify({ok:true,source:"National Weather Service",region:"Hawaii",retrieved_at:new Date().toISOString(),count:alerts.length,alerts}),{headers:{"content-type":"application/json; charset=utf-8","cache-control":"public, max-age=180, s-maxage=300","x-content-type-options":"nosniff"}});
      } catch (_) {
        return new Response(JSON.stringify({ok:false,error:"Official Hawaii weather alerts could not be reached."}),{status:502,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
      }
    }
    if (url.pathname === "/api/traffic/flow") {
      if (request.method !== "GET") return new Response("Method Not Allowed", {status:405,headers:{Allow:"GET"}});
      const key=String(env.TOMTOM_API_KEY||"").trim();
      if(!key) return new Response(JSON.stringify({ok:false,configured:false,error:"Add TOMTOM_API_KEY as a Cloudflare Worker secret to enable live road-flow data."}),{status:503,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
      const lat=Number(url.searchParams.get("lat")),lon=Number(url.searchParams.get("lon"));
      if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat<18.8||lat>22.4||lon< -160.6||lon> -154.5) return new Response(JSON.stringify({ok:false,error:"Coordinates are outside the Hawaii coverage region."}),{status:400,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
      const point=lat.toFixed(3)+","+lon.toFixed(3);
      const upstreamUrl=new URL("https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/10/json");
      upstreamUrl.searchParams.set("point",point);upstreamUrl.searchParams.set("unit","mph");upstreamUrl.searchParams.set("openLr","false");upstreamUrl.searchParams.set("key",key);
      try {
        const upstream=await fetch(upstreamUrl.toString(),{signal:AbortSignal.timeout(8000)});
        if(!upstream.ok) return new Response(JSON.stringify({ok:false,error:"TomTom Traffic Flow returned HTTP "+upstream.status}),{status:upstream.status===403?502:upstream.status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
        const payload=await upstream.json(),flow=payload&&payload.flowSegmentData;
        if(!flow||!Number.isFinite(Number(flow.currentSpeed))) return new Response(JSON.stringify({ok:false,error:"TomTom returned no usable road-flow segment."}),{status:502,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
        return new Response(JSON.stringify({ok:true,source:"TomTom Traffic Flow Segment Data",region:"Hawaii",retrieved_at:new Date().toISOString(),point:{lat,lon},current_speed_mph:Number(flow.currentSpeed),free_flow_speed_mph:Number(flow.freeFlowSpeed),current_travel_time_seconds:Number(flow.currentTravelTime),free_flow_travel_time_seconds:Number(flow.freeFlowTravelTime),confidence:Number(flow.confidence),road_closure:!!flow.roadClosure,coordinates:flow.coordinates||null}),{headers:{"content-type":"application/json; charset=utf-8","cache-control":"public, max-age=90, s-maxage=120","x-content-type-options":"nosniff"}});
      } catch (_) {
        return new Response(JSON.stringify({ok:false,error:"TomTom road-flow service could not be reached."}),{status:502,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
      }
    }

    // Fail with a useful diagnostic instead of throwing when the ASSETS binding
    // has not been attached by a successful Wrangler deployment.
    if (!env.ASSETS || typeof env.ASSETS.fetch !== "function") {
      return new Response("808.news static assets are not configured. Check the Cloudflare Worker ASSETS binding and redeploy.", {
        status: 503,
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "cache-control": "no-store"
        }
      });
    }

    // The static asset bundle contains .html files. Resolve clean URLs explicitly
    // so /news, /events and /es/ work with html_handling set to "none".
    const originalPath = url.pathname;
    const candidates = [];
    if (originalPath.endsWith("/")) {
      candidates.push(originalPath + "index.html");
    } else if (!/\.[a-z0-9]+$/i.test(originalPath)) {
      candidates.push(originalPath + ".html");
      candidates.push(originalPath + "/index.html");
    }

    for (const pathname of candidates) {
      const candidate = new URL(url);
      candidate.pathname = pathname;
      const response = await env.ASSETS.fetch(new Request(candidate, request));
      if (response.status !== 404) return response;
    }
    return env.ASSETS.fetch(request);
  }
};