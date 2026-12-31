import { handleSeraphinaChat } from "./seraphina-chat.js";
// HI808.news static asset worker. Uses the shared 423.rent Supabase project with 808-prefixed tables and dedicated 808 storage buckets; never place service-role keys in this public Worker config.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Apply the shared HI808 tropical identity consistently to every HTML page.
    const applyHi808Branding = async (response) => {
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("text/html") || response.status < 200 || response.status >= 300) return response;
      const html = await response.text();
      if (html.toLowerCase().indexOf("</head>") < 0 || html.includes("hi808-global-brand.js")) {
        return new Response(html, { status: response.status, statusText: response.statusText, headers: response.headers });
      }
      const assets = '<link rel="stylesheet" href="/hi808-global-brand.css?v=20261230.10"><script src="/hi808-global-brand.js?v=20261230.10" defer></script>';
      const headEnd = html.toLowerCase().indexOf("</head>");
      const branded = html.slice(0, headEnd) + assets + html.slice(headEnd);
      const headers = new Headers(response.headers);
      headers.delete("content-length");
      headers.delete("content-encoding");
      headers.delete("etag");
      headers.set("cache-control", "public, max-age=120, s-maxage=300");
      return new Response(branded, { status: response.status, statusText: response.statusText, headers });
    };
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
    if (url.pathname === "/api/horoscopes/daily.json") {
      if (request.method !== "GET") return new Response("Method Not Allowed", {status:405,headers:{Allow:"GET"}});
      const cacheKey=new Request("https://hi808.news/__cache/horoscopes/daily/"+new Date().toISOString().slice(0,10));
      const cache=caches.default;
      const cached=await cache.match(cacheKey);if(cached)return cached;
      const apiKey=String(env.GEMINI_API_KEY||env.GOOGLE_AI_API_KEY||"").trim();
      if(!apiKey)return new Response(JSON.stringify({error:"Daily horoscope generation is not configured. Add GEMINI_API_KEY as a Worker secret."}),{status:503,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
      const date=new Date().toISOString().slice(0,10);
      const model=String(env.GEMINI_MODEL||"gemini-2.0-flash-lite").replace(/[^a-zA-Z0-9._-]/g,"");
      const endpoint="https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent";
      const prompt="Create an original bilingual (English and Spanish) daily astrology reflection for "+date+". Return ONLY valid JSON with keys date, date_label, generated_at, sky_summary, host, editorial_research_by, signs, translations. signs must contain all 12 lowercase zodiac keys; each sign has headline, love, career, money, wellness, focus. translations.es must contain sky_summary and signs with the same 12 keys and the same six fields translated into natural Spanish. Do not claim specific planetary placements, transits, astronomical events, or ephemeris facts because no ephemeris data was supplied. Frame astrology as reflective entertainment, not evidence or prediction. Keep every field concise and original. host must be Seraphina and editorial_research_by Claudia Green.";
      try {
        const upstream=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":apiKey},body:JSON.stringify({contents:[{role:"user",parts:[{text:prompt}]}],generationConfig:{temperature:0.75,maxOutputTokens:7000,responseMimeType:"application/json"}}),signal:AbortSignal.timeout(25000)});
        const data=await upstream.json().catch(()=>({}));
        if(!upstream.ok)throw new Error("Gemini returned HTTP "+upstream.status);
        const raw=(data.candidates?.[0]?.content?.parts||[]).map(p=>p.text||"").join("").trim().replace(/^\`\`\`(?:json)?\s*/i,"").replace(/\s*\`\`\`$/,"");
        const edition=JSON.parse(raw);
        const signs=["aries","taurus","gemini","cancer","leo","virgo","libra","scorpio","sagittarius","capricorn","aquarius","pisces"];
        if(edition.date!==date||!edition.signs||!signs.every(s=>edition.signs[s]&&edition.signs[s].headline&&edition.signs[s].love))throw new Error("Gemini returned an incomplete horoscope edition");
        edition.generated_at=new Date().toISOString();
        const response=new Response(JSON.stringify(edition),{headers:{"content-type":"application/json; charset=utf-8","cache-control":"public, max-age=21600, s-maxage=21600","x-content-type-options":"nosniff"}});
        await cache.put(cacheKey,response.clone());return response;
      } catch(error) {
        return new Response(JSON.stringify({error:"The daily horoscope edition could not be generated right now. Please try again later."}),{status:502,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
      }
    }
    if (url.pathname === "/api/traffic/weather") {
      if (request.method !== "GET") return new Response("Method Not Allowed", {status:405,headers:{Allow:"GET"}});
      try {
        const upstream = await fetch("https://api.weather.gov/alerts/active?area=HI", {
          headers:{Accept:"application/geo+json","User-Agent":"HI808.news Hawaii Traffic Center (https://hi808.news/traffic)"},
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
    // Saved incident snapshot for the home page. One shared copy per Cloudflare
    // location, so visitors and the Refresh button cannot use up the TomTom quota.
    if (url.pathname === "/api/traffic/incidents") {
      if (request.method !== "GET") return new Response("Method Not Allowed", {status:405,headers:{Allow:"GET"}});
      const json=(body,status,cacheControl)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":cacheControl,"x-content-type-options":"nosniff"}});
      const key=String(env.TOMTOM_API_KEY||"").trim();
      if(!key) return json({error:"Live traffic is not set up yet (no TomTom key on the server)."},503,"no-store");
      const cacheKey=new Request("https://hi808.news/__cache/traffic/incidents");
      const cache=caches.default;const cached=await cache.match(cacheKey);if(cached)return cached;
      const hubs=[["Oahu · Honolulu",21.3099,-157.8581],["Maui · Kahului",20.8893,-156.4743],["Hawaii Island · Hilo",19.7297,-155.0900],["Hawaii Island · Kona",19.6390,-155.9969],["Kauai · Lihue",21.9811,-159.3711],["Molokai · Kaunakakai",21.0936,-157.0281],["Lanai · Lanai City",20.8270,-156.9234]];
      const data={},errors={};
      await Promise.all(hubs.map(async([name,lat,lon])=>{
        const d=12/111,dl=d/Math.cos(lat*Math.PI/180);
        const target=new URL("https://api.tomtom.com/traffic/services/5/incidentDetails");
        target.searchParams.set("key",key);
        target.searchParams.set("bbox",[lon-dl,lat-d,lon+dl,lat+d].map(n=>n.toFixed(4)).join(","));
        target.searchParams.set("fields","{incidents{type,geometry{type,coordinates},properties{iconCategory,magnitudeOfDelay,events{description,iconCategory},from,to,length,delay,roadNumbers}}}");
        target.searchParams.set("language","en-US");
        target.searchParams.set("timeValidityFilter","present");
        try{
          const upstream=await fetch(target.toString(),{signal:AbortSignal.timeout(9000)});
          if(!upstream.ok){errors[name]=String(upstream.status);return;}
          const payload=await upstream.json();
          if(!Array.isArray(payload.incidents)){errors[name]="bad response";return;}
          data[name]={incidents:payload.incidents};
        }catch(_){errors[name]="unreachable";}
      }));
      const ok=Object.keys(data).length>0;
      // Failures are kept briefly too, so a bad key is not retried on every visit.
      const response=json({updated:ok?new Date().toISOString():null,data,errors},200,ok?"public, max-age=60, s-maxage=900":"public, max-age=60, s-maxage=120");
      await cache.put(cacheKey,response.clone());return response;
    }
    if (url.pathname.startsWith("/api/traffic/tiles/")) {
      if (request.method !== "GET") return new Response("Method Not Allowed", {status:405,headers:{Allow:"GET"}});
      const match=url.pathname.match(/^\/api\/traffic\/tiles\/(flow|incidents)\/(\d{1,2})\/(\d+)\/(\d+)\.png$/);
      if(!match) return new Response("Not Found",{status:404});
      const kind=match[1],z=Number(match[2]),x=Number(match[3]),y=Number(match[4]);
      if(z<5||z>18||x<0||y<0||x>=2**z||y>=2**z) return new Response("Invalid tile coordinates",{status:400});
      const key=String(env.TOMTOM_API_KEY||"").trim();
      if(!key) return new Response("Traffic map is not configured. Add TOMTOM_API_KEY as a Worker secret.",{status:503,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store"}});
      const cacheKey=new Request("https://hi808.news/__traffic_tiles/"+kind+"/"+z+"/"+x+"/"+y+".png");
      const cache=caches.default;const cached=await cache.match(cacheKey);if(cached)return cached;
      const upstreamUrl=kind==="flow"
        ? "https://api.tomtom.com/maps/orbis/traffic/flow/raster/tile/"+z+"/"+x+"/"+y
        : "https://api.tomtom.com/maps/orbis/traffic/incidents/raster/tile/"+z+"/"+x+"/"+y;
      const target=new URL(upstreamUrl);
      target.searchParams.set("apiVersion","2");
      target.searchParams.set("style","dark");
      try{
        const upstream=await fetch(target.toString(),{headers:{"TomTom-Api-Key":key,Accept:"image/png"},signal:AbortSignal.timeout(10000)});
        if(!upstream.ok)return new Response("TomTom traffic tiles returned HTTP "+upstream.status,{status:upstream.status===403?502:upstream.status,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store"}});
        const response=new Response(upstream.body,{status:200,headers:{"content-type":"image/png","cache-control":"public, max-age=120, s-maxage=120","x-content-type-options":"nosniff"}});
        await cache.put(cacheKey,response.clone());return response;
      }catch(_){return new Response("TomTom traffic tiles are temporarily unavailable.",{status:502,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store"}});}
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
      return new Response("HI808.news static assets are not configured. Check the Cloudflare Worker ASSETS binding and redeploy.", {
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
      if (response.status !== 404) return applyHi808Branding(response);
    }
    return applyHi808Branding(await env.ASSETS.fetch(request));
  }
};