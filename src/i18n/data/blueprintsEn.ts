import type { StageNumber } from '../../types/game';

export interface BlueprintLocaleEntry {
  nodeLabels?: Record<string, string>;
  nodeRoles: Record<string, string>;
  edgeLabels?: Record<string, string>;
  story: {
    incident: {
      title: string;
      narration: string;
      realWorldCase: string;
    };
    resolutionSteps: Array<{
      title: string;
      narration: string;
    }>;
    aftermath: {
      statusLabel: string;
      narration: string;
      industryResult: string;
    };
  };
}

export const BLUEPRINTS_EN: Record<StageNumber, BlueprintLocaleEntry> = {
  1: {
    nodeRoles: {
      c: 'Mobile and browser clients issuing HTTP requests.',
      cdn: 'Caches static assets at the edge to slash origin load.',
      lb: 'Distributes incoming traffic evenly across stateless web nodes.',
      web: 'Stateless app tier scaled horizontally via Auto-Scaling.',
      redis: 'In-memory cache absorbing repeat reads before hitting the DB.',
      db: 'Primary handles writes; read replicas serve heavy SELECT queries.',
    },
    edgeLabels: { 'c->cdn': 'Static', 'c->lb': 'API' },
    story: {
      incident: {
        title: 'The Fail Whale Arrives',
        narration: 'Your viral app runs on a single box. Friday night hits 10× load, CPU smokes, and users stare at a cartoon whale.',
        realWorldCase: 'Twitter’s iconic 2008 “Fail Whale” outage era',
      },
      resolutionSteps: [
        {
          title: 'Offload Static Floods at the Edge',
          narration: 'Push images, JS, and CSS to a CDN—instantly wiping out over half of boring origin bandwidth.',
        },
        {
          title: 'Load Balance + Stateless Web Tier',
          narration: 'Place a Load Balancer in front of stateless web nodes so any crashing box can be swapped painlessly.',
        },
        {
          title: 'Cache & Read Replicas Save the DB',
          narration: 'Hot reads hit Redis first; writes go to Primary while replicas share reads so the DB can breathe.',
        },
      ],
      aftermath: {
        statusLabel: 'System Running Smoothly',
        narration: 'SLA returns to 99.99%, the grumpy boss quiets down, and you actually log off at 6 PM Friday.',
        industryResult: 'Real world: Twitter and Instagram used this exact ladder to survive their hypergrowth.',
      },
    },
  },
  2: {
    nodeRoles: {
      dau: 'Convert DAU via 86,400 sec/day into average and 2–5× peak QPS.',
      mem: 'Apply the 80/20 rule to estimate RAM needed for hot cached data.',
      disk: 'Multiply daily writes by 5-year retention to size total storage.',
      shard: 'Plan shard counts and egress budgets before single-node limits hit.',
    },
    story: {
      incident: {
        title: 'Guesswork Capacity Sizing Disaster',
        narration: 'The PM said “probably not many users.” Launch day spiked 5× above average, filling disks and torching the budget.',
        realWorldCase: 'Pokémon GO’s 2016 launch hitting 50× its estimated traffic',
      },
      resolutionSteps: [
        {
          title: 'Back-of-the-Envelope Peak Math',
          narration: 'Divide DAU by 86,400 seconds for avg QPS, then multiply by peak factor for the real survival bar.',
        },
        {
          title: 'Size RAM & 5-Year Disk',
          narration: 'Use 80/20 hot-set math for cache memory and verify 5-year storage before disks hit 100%.',
        },
        {
          title: 'Plan Sharding Early',
          narration: 'Once math breaks a single DB, design Sharded DB upfront instead of migrating at 3 AM.',
        },
      ],
      aftermath: {
        statusLabel: 'Budget & Capacity On Target',
        narration: 'The CFO stops chasing you with spreadsheets—your cluster scales calmly right before the spike.',
        industryResult: 'Real world: Google SRE requires peak capacity estimates before launching any service.',
      },
    },
  },
  3: {
    nodeLabels: {
      s1: 'Step 1 Clarify',
      s2: 'Step 2 HLD',
      s3: 'Step 3 Deep Dive',
      s4: 'Step 4 Wrap Up',
    },
    nodeRoles: {
      s1: 'Clarify functional scope, traffic scale, and SLA targets.',
      s2: 'Define API contracts and sketch a clean high-level MVP diagram.',
      s3: 'Deep-dive true bottlenecks: schemas, sharding, and fault tolerance.',
      s4: 'Add Prometheus metrics, alerting, logs, and scaling trade-offs.',
    },
    story: {
      incident: {
        title: 'Coding Before Clarifying Requirements',
        narration: 'After a 5-minute meeting everyone rushed into microservices. Three months later nobody agreed on SLA or scope.',
        realWorldCase: 'Knight Capital’s 2012 $440M deployment loss without proper checks or monitoring',
      },
      resolutionSteps: [
        {
          title: 'Clarify Boundaries & NFRs First',
          narration: 'Write down features, peak QPS, and target latency upfront—no blind coding.',
        },
        {
          title: 'Deep-Dive Real Bottlenecks',
          narration: 'Spend 80% of energy on SPOFs and failover instead of debating login buttons for half an hour.',
        },
        {
          title: 'Wire Observability & Rollback Paths',
          narration: 'Hook up Prometheus metrics and alerts so incidents get spotted and mitigated in seconds.',
        },
      ],
      aftermath: {
        statusLabel: 'Design Review Approved',
        narration: 'The Staff Engineer smiles and nods—even scope-creeping stakeholders run out of objections.',
        industryResult: 'Real world: Amazon PR/FAQs and Google Design Docs enforce explicit assumptions & observability.',
      },
    },
  },
  4: {
    nodeRoles: {
      c: 'Clients sending both legitimate and abusive API bursts.',
      gw: 'Enforces rate limits at the edge with clean HTTP 429 backoff.',
      rl: 'Token Bucket allows bursts; Sliding Window kills edge spikes.',
      redis: 'Shared cluster counter tracking request timestamps & quotas.',
      api: 'Protected core microservices spared from sudden spikes.',
    },
    edgeLabels: { 'gw->api': 'Allow' },
    story: {
      incident: {
        title: 'Scrapers & Bursts Melt the API',
        narration: 'With no rate limiter, a runaway scraper fired 5,000 req/s overnight—torching both servers and cloud bills.',
        realWorldCase: '2016 Dyn DNS flood and flash-sale unthrottled retry storms',
      },
      resolutionSteps: [
        {
          title: 'Stand Up an Edge API Gateway',
          narration: 'Hand abusive callers a polite HTTP 429 at the door before they ever touch backend compute.',
        },
        {
          title: 'Pick the Right Limiter Algorithm',
          narration: 'Token Bucket passes short legitimate bursts; Sliding Window stops double-quota edge spikes.',
        },
        {
          title: 'Guard Core Backend APIs',
          narration: 'Sync counters inside Redis so only quota-compliant traffic reaches your core services.',
        },
      ],
      aftermath: {
        statusLabel: 'Abusive Traffic Blocked at Edge',
        narration: 'The scraper stares at a wall of 429s while your backend latency graph looks flat as glass.',
        industryResult: 'Real world: Stripe and Cloudflare protect millions of req/s via distributed edge rate limiting.',
      },
    },
  },
  5: {
    nodeRoles: {
      key: 'Hashes each key onto a 0..2³² circular coordinate space.',
      ring: 'Walks clockwise to the next live node so churn only hits neighbors.',
      vn: 'Maps each physical host to many ring slots to kill hot-shard skew.',
      s1: 'Cluster servers storing cached objects or KV partitions.',
    },
    edgeLabels: { 'ring->s1': 'K/N remap' },
    story: {
      incident: {
        title: 'Unplugging One Cache Kills the Site',
        narration: 'Using hash(key) % N meant losing 1 node invalidated 80% of cache keys at once—instantly flattening the DB.',
        realWorldCase: 'Classic modulo-rehash cache avalanches during cluster scaling',
      },
      resolutionSteps: [
        {
          title: 'Wrap the Hash Space into a Ring',
          narration: 'Place keys and nodes on a Hash Ring so node churn only moves roughly K/N keys.',
        },
        {
          title: 'Spread Virtual Nodes Evenly',
          narration: 'Give each machine hundreds of virtual slots so no single shard fries while neighbors idle.',
        },
        {
          title: 'Route Smoothly to Live Nodes',
          narration: 'Adding capacity no longer requires crossing your fingers at 3 AM.',
        },
      ],
      aftermath: {
        statusLabel: 'Zero-Downtime Elastic Scaling',
        narration: 'Cache hit rate stays above 96% while SREs swap nodes one-handed over boba tea.',
        industryResult: 'Real world: Discord and Amazon DynamoDB use consistent hashing for seamless rebalancing.',
      },
    },
  },
  6: {
    nodeRoles: {
      cli: 'Issues PUT / GET calls to any coordinator node.',
      coord: 'Selects N replica nodes from the hash ring and runs Quorum.',
      q: 'Enforces W + R > N so reads always overlap the latest write.',
      hh: 'Buffers writes during transient outages and replays when back.',
      lsm: 'Write-ahead log + SSTables balancing high write speed & durability.',
    },
    story: {
      incident: {
        title: '43-Second Fiber Cut Split Brain',
        narration: 'Cross-DC fiber snapped. Both regions crowned themselves Primary and diverged—reconciling orders felt hopeless.',
        realWorldCase: 'GitHub’s 2018 MySQL East-Coast fiber partition & split-brain outage',
      },
      resolutionSteps: [
        {
          title: 'Coordinator Enforces Quorum',
          narration: 'With W + R > N, every read quorum overlaps the freshest written replica.',
        },
        {
          title: 'Bridge Outages with Hinted Handoff',
          narration: 'Healthy neighbors take temporary notes for unreachable nodes and replay them automatically.',
        },
        {
          title: 'WAL + SSTable Durable Storage',
          narration: 'Append-only logs compact into SSTables so sudden power loss never drops committed writes.',
        },
      ],
      aftermath: {
        statusLabel: 'Split Brain Resolved & Consistent',
        narration: 'Consistency and availability stay balanced—no more reconciling lost orders in Excel.',
        industryResult: 'Real world: Amazon Dynamo and Apache Cassandra power global writes with this exact blueprint.',
      },
    },
  },
  7: {
    nodeRoles: {
      ts: '41-bit millisecond timestamp keeping IDs roughly time-sorted.',
      mid: '10-bit worker/DC identifier preventing cross-machine collisions.',
      seq: '12-bit sequence yielding 4,096 unique IDs per millisecond.',
      id: 'Lock-free 64-bit distributed primary key at massive throughput.',
    },
    story: {
      incident: {
        title: 'Auto-Increment Locks & Clock Drift',
        narration: 'Single-DB auto-increment jammed writes; switching to random UUIDs shattered B+Tree indexes to a crawl.',
        realWorldCase: 'Twitter’s 2010 migration from MySQL sequences to Snowflake IDs',
      },
      resolutionSteps: [
        {
          title: 'Split Timestamp & Worker Bits',
          narration: '41-bit timestamps keep keys time-ordered while 10-bit worker IDs isolate every host.',
        },
        {
          title: 'Add 12-Bit Millisecond Sequence',
          narration: 'Even 4,000 orders inside one millisecond generate lock-free right inside RAM.',
        },
        {
          title: 'Assemble 64-Bit Snowflake ID',
          narration: 'Half the size of 128-bit UUIDs and perfectly aligned with clustered DB indexes.',
        },
      ],
      aftermath: {
        statusLabel: 'Hundreds of Thousands of IDs/sec',
        narration: 'Primary-key contention vanished and ID ordering is so neat it brings tears to engineers’ eyes.',
        industryResult: 'Real world: Twitter, Discord, and Instagram rely on 64-bit Snowflake-style IDs.',
      },
    },
  },
  8: {
    nodeRoles: {
      c: 'Clicks short links expecting sub-10ms 301/302 redirects.',
      bf: 'Filters definitely-invalid short codes before hitting cache or DB.',
      b62: 'Encodes unique integer IDs into 7-char alphanumeric short codes.',
      cache: 'Serves hot redirect targets straight out of RAM.',
      db: 'Stores durable short-code to long-URL mappings.',
    },
    edgeLabels: { 'c->b62': 'Create' },
    story: {
      incident: {
        title: 'Fake Short Codes Punch Through to DB',
        narration: 'Attackers probed 100k bogus URLs. Redis missed every single one, pounding the DB while real users spun.',
        realWorldCase: 'Bitly and short-link services mitigating cache penetration & hash collisions',
      },
      resolutionSteps: [
        {
          title: 'Block Misses with Bloom Filter',
          narration: 'A tiny bit-array rejects bogus codes immediately before Redis or DB ever see them.',
        },
        {
          title: 'Collision-Free Base62 Encoding',
          narration: 'Convert unique ascending IDs directly to 7-char Base62—zero hash-collision retries.',
        },
        {
          title: 'Serve Hot Links from Memory',
          narration: 'Keep viral redirects cached in Redis for single-digit millisecond hops.',
        },
      ],
      aftermath: {
        statusLabel: '5ms Redirects Locked In',
        narration: 'Bogus probes bounce harmlessly off Bloom Filter and DB read load plunges 92%.',
        industryResult: 'Real world: Bitly handles billions of low-latency redirects and clicks daily.',
      },
    },
  },
  9: {
    nodeRoles: {
      uf: 'Schedules pending URLs by priority and per-host politeness.',
      dns: 'Caches DNS locally so fetchers never stall on resolvers.',
      dl: 'Fetches pages in parallel while dodging infinite Spider Traps.',
      bf: 'Dedupes seen URLs and content fingerprints to kill loops.',
      st: 'Stores parsed page snapshots for downstream indexing.',
    },
    story: {
      incident: {
        title: 'Crawler Trapped in an Infinite Calendar',
        narration: 'Without dedupe or politeness, your bot crawled a dynamic calendar all the way to year 9999—earning a global IP ban.',
        realWorldCase: 'Classic search-engine “Spider Trap” and politeness queue engineering',
      },
      resolutionSteps: [
        {
          title: 'Enforce Politeness in URL Frontier',
          narration: 'Space out per-domain fetches and resolve domains via local DNS Cache.',
        },
        {
          title: 'Cap Depth Inside HTML Fetcher',
          narration: 'Limit URL length and redirect hops to bail cleanly out of dynamic traps.',
        },
        {
          title: 'Dedupe via Bloom Filter Before Store',
          narration: 'Skip already-visited URLs and fingerprints so only clean pages hit Content Store.',
        },
      ],
      aftermath: {
        statusLabel: 'Polite Global Crawl Pipeline',
        narration: 'Angry webmaster emails stopped overnight and index coverage hit an all-time high.',
        industryResult: 'Real world: Googlebot crawls billions of pages politely using distributed frontiers & robots.txt.',
      },
    },
  },
  10: {
    nodeRoles: {
      svc: 'Validates user preferences and emits notification events.',
      mq: 'Absorbs bursty campaign blasts asynchronously via Kafka.',
      wk: 'Parallel workers integrate APNs, FCM, SMS, and Email.',
      dlq: 'Isolates failed deliveries for safe exponential-backoff retry.',
      usr: 'End-user devices receiving alerts reliably.',
    },
    edgeLabels: { 'wk->dlq': 'Retry' },
    story: {
      incident: {
        title: 'One-Click Million-User Blast Outage',
        narration: 'Marketing called push APIs synchronously during a promo. One provider hiccup froze checkout and spammed duplicate SMS.',
        realWorldCase: '2018 Hawaii false-alert & enterprise notification retry storms',
      },
      resolutionSteps: [
        {
          title: 'Buffer Blasts with Kafka',
          narration: 'Enqueue events and return 200 immediately so downstream workers drain bursts smoothly.',
        },
        {
          title: 'Isolate Channel Worker Pools',
          narration: 'Separate iOS, Android, and Email workers so one flaky vendor never blocks the rest.',
        },
        {
          title: 'DLQ + Exponential Backoff',
          narration: 'Send failed deliveries to the Dead Letter Queue—no lost invoices and no retry spam.',
        },
      ],
      aftermath: {
        statusLabel: 'Reliable Non-Blocking Delivery',
        narration: 'Marketing ran its promo happily while checkout latency never even twitched.',
        industryResult: 'Real world: Uber and Shopee power billions of alerts using event queues + DLQs.',
      },
    },
  },
  11: {
    nodeRoles: {
      post: 'Stores new posts and detects normal vs celebrity authors.',
      fw: 'Pre-pushes normal users’ posts into followers’ Redis feeds.',
      fr: 'Pulls celebrity posts at read time to prevent write explosions.',
      cache: 'Merges pre-pushed and live posts for instant first-screen feeds.',
    },
    edgeLabels: { 'post->fw': 'Normal', 'post->fr': 'Celeb' },
    story: {
      incident: {
        title: 'Viral Selfie Melts the Feed Queue',
        narration: 'An 80M-follower megastar posted. Pure push tried writing 80M mailboxes at once, spiking queue lag to 30 minutes.',
        realWorldCase: 'Ticketmaster Taylor Swift meltdown & Weibo celebrity hot-key outages',
      },
      resolutionSteps: [
        {
          title: 'Fanout-on-Write for Regular Users',
          narration: 'Pre-push posts from regular accounts straight into followers’ timelines for instant reads.',
        },
        {
          title: 'Fanout-on-Read for Celebrities',
          narration: 'Switch viral accounts to pull mode, merging posts when followers open the app.',
        },
        {
          title: 'Merge Seamlessly in Feed Cache',
          narration: 'Combine pre-pushed feeds with live celeb posts for speed without hot-shard meltdowns.',
        },
      ],
      aftermath: {
        statusLabel: 'Smooth Feeds Through Viral Peaks',
        narration: 'Fans liked the selfie within seconds while your on-call pager stayed eerily silent.',
        industryResult: 'Real world: X (Twitter) and Instagram use hybrid push/pull fanout for celebrity traffic.',
      },
    },
  },
  12: {
    nodeRoles: {
      c: 'Maintains a full-duplex persistent socket for real-time chat.',
      ws: 'Manages hundreds of thousands of active WebSocket sessions.',
      hb: 'Sweeps dead half-open sockets via periodic ping/pong checks.',
      kv: 'Persists ordered chat history in high-write Cassandra/KV.',
      pn: 'Dispatches push alerts whenever a recipient is offline.',
    },
    edgeLabels: { 'ws->pn': 'Offline' },
    story: {
      incident: {
        title: '100k Zombie Sockets Exhaust FDs',
        narration: 'Short polling burned bandwidth; switching to long sockets without heartbeats leaked FDs until the host froze.',
        realWorldCase: 'Discord’s journey to 10M+ sockets & WhatsApp’s 1M/host tuning',
      },
      resolutionSteps: [
        {
          title: 'Full-Duplex WebSocket Gateways',
          narration: 'Push messages instantly over persistent sockets—no more frantic polling.',
        },
        {
          title: 'Sweep Zombies with Heartbeat',
          narration: 'Tiny periodic pings detect silent drops and immediately reclaim descriptors.',
        },
        {
          title: 'Message KV + Offline Push Handoff',
          narration: 'Persist history in Cassandra/KV and hand offline users straight to Push Svc.',
        },
      ],
      aftermath: {
        statusLabel: '50ms Global Chat Delivery',
        narration: 'Messages arrive faster than ever while host memory stays flat as a ruler.',
        industryResult: 'Real world: WhatsApp and Slack combine persistent gateways with heartbeats for rock-solid presence.',
      },
    },
  },
  13: {
    nodeRoles: {
      q: 'Sends low-latency prefix queries on each keystroke.',
      tk: 'Serves top K suggestions straight from RAM for hot prefixes.',
      trie: 'Sharded prefix tree storing precomputed ranked suggestions.',
      agg: 'Batches search logs offline to rebuild fresh Trie snapshots.',
      out: 'Returns ranked autocomplete results under 100ms.',
    },
    story: {
      incident: {
        title: 'SQL LIKE %query% on Every Keystroke',
        narration: 'Typing “iphone” fired 6 full-table scans, pinning DB CPU at 100% until users finished typing before results appeared.',
        realWorldCase: 'Google Search’s million-QPS Instant Autocomplete architecture',
      },
      resolutionSteps: [
        {
          title: 'Serve Hot Prefixes from Top-K Cache',
          narration: 'Cache top results for “a”, “ip”, and “how” in RAM—90% of hits return instantly.',
        },
        {
          title: 'Index with Sharded Trie Tree',
          narration: 'Store pre-ranked Top-K lists on Trie nodes for blazingly fast prefix lookups.',
        },
        {
          title: 'Aggregate Logs Offline',
          narration: 'Rebuild trending snapshots in batch jobs—never lock the live query path.',
        },
      ],
      aftermath: {
        statusLabel: '20ms Instant Autocomplete',
        narration: 'Even the boss’s live-demo typo got rescued smoothly before anyone noticed.',
        industryResult: 'Real world: Google, Amazon, and Algolia pair prefix caches with sharded Tries.',
      },
    },
  },
  14: {
    nodeRoles: {
      up: 'Uploads raw master video straight to object storage.',
      dag: 'Runs parallel transcoding, chunking, and thumbnail DAG jobs.',
      s3: 'Stores multi-resolution HLS video segments durably.',
      cdn: 'Serves segments from edge PoPs with Adaptive Bitrate switching.',
      vw: 'Global viewers enjoying smooth low-buffering playback.',
    },
    story: {
      incident: {
        title: 'Raw 4K Uploads Torch the Bandwidth Bill',
        narration: 'Serving raw 2GB masters to phones turned subway commutes into slideshows and blew up the egress budget.',
        realWorldCase: 'Netflix Open Connect & YouTube global transcoding optimization',
      },
      resolutionSteps: [
        {
          title: 'Parallel DAG Transcoding',
          narration: 'Chunk uploads and fan out DAG tasks to generate 360p/720p/1080p/4K and thumbnails.',
        },
        {
          title: 'Store Chunks in Object Store',
          narration: 'Keep every HLS segment inside durable object storage—never tie up app servers.',
        },
        {
          title: 'CDN Edge + Adaptive Bitrate',
          narration: 'Drop quality smoothly inside elevators while serving hot hits from nearby edges.',
        },
      ],
      aftermath: {
        statusLabel: 'Zero Buffering & 65% Egress Saved',
        narration: 'Streams stay smooth underground, and the CFO finally smiled looking at cloud egress.',
        industryResult: 'Real world: Netflix embeds Open Connect appliances directly inside ISP networks.',
      },
    },
  },
  15: {
    nodeRoles: {
      cli: 'Detects local edits and hashes only changed chunks.',
      blk: 'Chunks, compresses, and encrypts deltas into cloud storage.',
      meta: 'Strongly consistent DB storing file versions & block manifests.',
      mq: 'Pushes sync hints to all other devices via WS/long-poll.',
      dev: 'Pulls only changed delta blocks to stay in sync.',
    },
    story: {
      incident: {
        title: 'Fixing One Typo Re-Uploads 2GB',
        narration: 'Two laptops edited the same huge deck and uploaded it whole—choking bandwidth and overwriting last night’s work.',
        realWorldCase: 'Dropbox’s block-level Delta Sync + S3 architecture breakthrough',
      },
      resolutionSteps: [
        {
          title: 'Upload Only Changed Delta Blocks',
          narration: 'Send just the modified megabytes to Block Server, slashing upload traffic by 95%.',
        },
        {
          title: 'Consistent Metadata Versioning',
          narration: 'Track chunk manifests & revision history separately so accidental overwrites vanish.',
        },
        {
          title: 'Instant Multi-Device Sync Alerts',
          narration: 'Notify peer laptops via Notify Svc so each pulls only the fresh delta.',
        },
      ],
      aftermath: {
        statusLabel: '0.3s Cross-Device Delta Sync',
        narration: 'No more panicked Slack pings over overwritten slides—truly enterprise-grade sync.',
        industryResult: 'Real world: Dropbox and Google Drive split encrypted block storage from metadata.',
      },
    },
  },
  16: {
    nodeRoles: {
      edge: 'Unites CDN, API Gateway, and dual-layer rate limits at the edge.',
      svc: 'Horizontally scalable stateless APIs + real-time WebSockets.',
      mq: 'Async Kafka queues & DLQ loops flattening extreme bursts.',
      kv: 'Consistent hashing + Quorum W+R>N guarding HA storage.',
      obs: 'Multi-DC active-active & alerts holding five nines.',
    },
    story: {
      incident: {
        title: 'The Black Friday Perfect Storm',
        narration: 'Flash sales, a fiber cut, a viral celebrity post, and a DDoS hit simultaneously—no single trick can survive alone.',
        realWorldCase: 'AWS 2021 us-east-1 outage & global 1M-QPS Singles’ Day drills',
      },
      resolutionSteps: [
        {
          title: 'Unified Edge Defense',
          narration: 'CDN, API Gateway, and dual rate limiters stop invalid and malicious traffic right outside.',
        },
        {
          title: 'Stateless + Async Choreography',
          narration: 'Fast reads hit stateless/WS tiers; heavy writes drain cleanly through Kafka + DLQ.',
        },
        {
          title: 'Multi-DC Resilient Core',
          narration: 'Consistent hashing, Quorum W+R>N, and live alerts hold SLA steady through chaos.',
        },
      ],
      aftermath: {
        statusLabel: 'Master Architect Certified!',
        narration: 'You conquered every chapter of Friday Deploy—no outage stands between you and the weekend!',
        industryResult: 'Real world: There are no silver bullets, only thoughtful trade-offs refined in production.',
      },
    },
  },
};
