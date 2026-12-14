// invented listening profile for the demo, shaped like the spotify web api
// responses the dashboard already reads. art is self-hosted in public/demo-art
// so the demo works for anyone without a spotify login.

const ARTISTS = {
  "frank-ocean": ["Frank Ocean", ["alternative r&b", "neo soul"], 1_380_000],
  sza: ["SZA", ["r&b", "alternative r&b"], 2_950_000],
  "kendrick-lamar": ["Kendrick Lamar", ["hip hop", "west coast hip hop"], 3_210_000],
  radiohead: ["Radiohead", ["art rock", "alternative rock"], 1_120_000],
  "phoebe-bridgers": ["Phoebe Bridgers", ["indie folk", "indie pop"], 410_000],
  "tame-impala": ["Tame Impala", ["psychedelic pop", "neo-psychedelic"], 960_000],
  "steve-lacy": ["Steve Lacy", ["alternative r&b", "bedroom pop"], 530_000],
  mitski: ["Mitski", ["art pop", "indie rock"], 870_000],
  "daniel-caesar": ["Daniel Caesar", ["r&b", "neo soul"], 640_000],
  "fleetwood-mac": ["Fleetwood Mac", ["soft rock", "classic rock"], 1_050_000],
  clairo: ["Clairo", ["bedroom pop", "indie pop"], 620_000],
  "tyler-the-creator": ["Tyler, The Creator", ["hip hop", "alternative hip hop"], 2_180_000],
  "bon-iver": ["Bon Iver", ["indie folk", "chamber pop"], 590_000],
  "japanese-breakfast": ["Japanese Breakfast", ["indie pop", "art pop"], 180_000],
  "kali-uchis": ["Kali Uchis", ["alternative r&b", "latin pop"], 760_000],
  "beach-house": ["Beach House", ["dream pop", "indie rock"], 480_000],
  "the-strokes": ["The Strokes", ["garage rock", "indie rock"], 830_000],
  solange: ["Solange", ["neo soul", "alternative r&b"], 290_000],
  "sufjan-stevens": ["Sufjan Stevens", ["indie folk", "chamber pop"], 350_000],
  boygenius: ["boygenius", ["indie rock", "indie folk"], 160_000],
  "mac-miller": ["Mac Miller", ["hip hop", "alternative hip hop"], 1_470_000],
  "faye-webster": ["Faye Webster", ["indie pop", "alt country"], 210_000],
  "childish-gambino": ["Childish Gambino", ["neo soul", "funk"], 1_630_000],
};

// album id -> [name, artist id, release date, tracks as [id, name, length, featured artist ids]]
const ALBUMS = {
  blonde: ["Blonde", "frank-ocean", "2016-08-20", [
    ["nikes", "Nikes", "5:14"],
    ["ivy", "Ivy", "4:09"],
    ["pink-white", "Pink + White", "3:04"],
    ["self-control", "Self Control", "4:09"],
    ["nights", "Nights", "5:07"],
    ["white-ferrari", "White Ferrari", "4:08"],
  ]],
  sos: ["SOS", "sza", "2022-12-09", [
    ["kill-bill", "Kill Bill", "2:33"],
    ["snooze", "Snooze", "3:21"],
    ["good-days", "Good Days", "4:39"],
    ["nobody-gets-me", "Nobody Gets Me", "3:00"],
  ]],
  gnx: ["GNX", "kendrick-lamar", "2024-11-22", [
    ["luther", "luther", "2:57", ["sza"]],
    ["tv-off", "tv off", "3:40"],
  ]],
  "to-pimp-a-butterfly": ["To Pimp a Butterfly", "kendrick-lamar", "2015-03-15", [
    ["alright", "Alright", "3:39"],
  ]],
  "in-rainbows": ["In Rainbows", "radiohead", "2007-10-10", [
    ["weird-fishes", "Weird Fishes/Arpeggi", "5:18"],
    ["reckoner", "Reckoner", "4:50"],
  ]],
  punisher: ["Punisher", "phoebe-bridgers", "2020-06-18", [
    ["kyoto", "Kyoto", "3:04"],
    ["moon-song", "Moon Song", "4:37"],
  ]],
  currents: ["Currents", "tame-impala", "2015-07-17", [
    ["less-i-know", "The Less I Know The Better", "3:36"],
  ]],
  "gemini-rights": ["Gemini Rights", "steve-lacy", "2022-07-15", [
    ["bad-habit", "Bad Habit", "3:52"],
    ["helmet", "Helmet", "3:15"],
  ]],
  "be-the-cowboy": ["Be the Cowboy", "mitski", "2018-08-17", [
    ["nobody", "Nobody", "3:13"],
    ["washing-machine-heart", "Washing Machine Heart", "2:08"],
  ]],
  freudian: ["Freudian", "daniel-caesar", "2017-08-25", [
    ["best-part", "Best Part", "3:29"],
  ]],
  rumours: ["Rumours", "fleetwood-mac", "1977-02-04", [
    ["dreams", "Dreams", "4:17"],
  ]],
  charm: ["Charm", "clairo", "2024-07-12", [
    ["sexy-to-someone", "Sexy to Someone", "3:16"],
    ["juna", "Juna", "3:29"],
    ["second-nature", "Second Nature", "3:42"],
    ["add-up-my-love", "Add Up My Love", "3:34"],
  ]],
  chromakopia: ["CHROMAKOPIA", "tyler-the-creator", "2024-10-28", [
    ["st-chroma", "St. Chroma", "3:17"],
    ["noid", "Noid", "4:43"],
    ["darling-i", "Darling, I", "4:12"],
  ]],
  "for-emma": ["For Emma, Forever Ago", "bon-iver", "2007-07-08", [
    ["skinny-love", "Skinny Love", "3:58"],
    ["re-stacks", "Re: Stacks", "6:41"],
  ]],
  jubilee: ["Jubilee", "japanese-breakfast", "2021-06-04", [
    ["be-sweet", "Be Sweet", "3:33"],
  ]],
  isolation: ["Isolation", "kali-uchis", "2018-04-06", [
    ["after-the-storm", "After The Storm", "3:27"],
  ]],
  bloom: ["Bloom", "beach-house", "2012-05-15", [
    ["myth", "Myth", "4:18"],
  ]],
  "the-record": ["the record", "boygenius", "2023-03-31", [
    ["not-strong-enough", "Not Strong Enough", "3:55"],
  ]],
  "atlanta-millionaires-club": ["Atlanta Millionaires Club", "faye-webster", "2019-05-24", [
    ["kingston", "Kingston", "3:08"],
  ]],
  "awaken-my-love": ["\"Awaken, My Love!\"", "childish-gambino", "2016-12-02", [
    ["redbone", "Redbone", "5:27"],
  ]],
};

const TOP_TRACKS = {
  short_term: [
    "sexy-to-someone", "juna", "luther", "st-chroma", "darling-i",
    "kill-bill", "second-nature", "noid", "tv-off", "kingston",
    "be-sweet", "not-strong-enough", "bad-habit", "snooze", "add-up-my-love",
  ],
  medium_term: [
    "kill-bill", "snooze", "white-ferrari", "sexy-to-someone", "bad-habit",
    "luther", "nobody-gets-me", "good-days", "not-strong-enough", "best-part",
    "kyoto", "darling-i", "less-i-know", "helmet", "nights",
  ],
  long_term: [
    "white-ferrari", "nights", "weird-fishes", "pink-white", "dreams",
    "self-control", "best-part", "skinny-love", "nobody", "kyoto",
    "redbone", "reckoner", "ivy", "alright", "myth",
  ],
};

const TOP_ARTISTS = {
  short_term: [
    "clairo", "tyler-the-creator", "sza", "kendrick-lamar", "faye-webster",
    "japanese-breakfast", "boygenius", "steve-lacy", "frank-ocean", "mitski",
    "kali-uchis", "beach-house", "phoebe-bridgers", "daniel-caesar", "mac-miller",
  ],
  medium_term: [
    "sza", "frank-ocean", "clairo", "steve-lacy", "kendrick-lamar",
    "boygenius", "daniel-caesar", "tyler-the-creator", "phoebe-bridgers", "tame-impala",
    "mitski", "solange", "japanese-breakfast", "faye-webster", "radiohead",
  ],
  long_term: [
    "frank-ocean", "radiohead", "sza", "fleetwood-mac", "phoebe-bridgers",
    "daniel-caesar", "kendrick-lamar", "bon-iver", "tame-impala", "mitski",
    "beach-house", "childish-gambino", "the-strokes", "sufjan-stevens", "solange",
  ],
};

// [days ago, local time, track id], newest first like the real endpoint
const RECENT_PLAYS = [
  [1, "23:34", "moon-song"], [1, "23:30", "re-stacks"], [1, "22:44", "myth"],
  [1, "22:40", "kingston"], [1, "21:15", "darling-i"], [1, "21:11", "st-chroma"],
  [1, "21:06", "juna"], [1, "21:02", "sexy-to-someone"], [1, "17:34", "luther"],
  [1, "17:30", "tv-off"], [1, "12:40", "be-sweet"], [1, "08:13", "noid"],
  [1, "08:09", "kill-bill"], [1, "08:05", "second-nature"], [1, "00:20", "white-ferrari"],
  [2, "23:50", "nights"], [2, "22:05", "not-strong-enough"], [2, "21:20", "bad-habit"],
  [2, "20:53", "add-up-my-love"], [2, "20:49", "snooze"], [2, "20:45", "sexy-to-someone"],
  [2, "18:24", "after-the-storm"], [2, "18:20", "helmet"], [2, "13:10", "washing-machine-heart"],
  [2, "08:00", "juna"],
];

// [name, track count, album whose cover stands in for the playlist art]
const PLAYLISTS = [
  ["late night drive", 64, "blonde"],
  ["sunday reset", 41, "charm"],
  ["deep focus", 118, "in-rainbows"],
  ["gym, but make it sad", 37, "punisher"],
  ["kitchen dancing", 52, "awaken-my-love"],
  ["road trip '26", 89, "rumours"],
  ["rainy commute", 46, "bloom"],
  ["on repeat lately", 30, "chromakopia"],
];

function image(kind, id) {
  return [{ url: `/demo-art/${kind}/${id}.jpg`, width: 240, height: 240 }];
}

function artistRef(id) {
  return { id, name: ARTISTS[id][0], type: "artist" };
}

function toMs(length) {
  const [m, s] = length.split(":").map(Number);
  return (m * 60 + s) * 1000;
}

// flatten albums into a track lookup so lists can reference tracks by id
const TRACKS = new Map();
Object.entries(ALBUMS).forEach(([albumId, [albumName, artistId, releaseDate, tracks]]) => {
  const album = {
    id: albumId,
    name: albumName,
    release_date: releaseDate,
    artists: [artistRef(artistId)],
    images: image("albums", albumId),
  };
  tracks.forEach(([id, name, length, featured = []]) => {
    TRACKS.set(id, {
      id,
      name,
      duration_ms: toMs(length),
      artists: [artistRef(artistId), ...featured.map(artistRef)],
      album,
      type: "track",
    });
  });
});

function artistObject(id) {
  const [name, genres, followers] = ARTISTS[id];
  return {
    id,
    name,
    genres,
    followers: { total: followers },
    images: image("artists", id),
    type: "artist",
  };
}

// anchor plays to the visitor's own calendar so dates stay fresh and the
// activity chart keeps its evening-heavy shape in any time zone
function recentlyPlayed() {
  const today = new Date();
  return RECENT_PLAYS.map(([daysAgo, time, trackId]) => {
    const [h, m] = time.split(":").map(Number);
    const playedAt = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - daysAgo,
      h,
      m
    );
    return { track: TRACKS.get(trackId), played_at: playedAt.toISOString() };
  });
}

const DEMO_PROFILE = {
  id: "demo-listener",
  display_name: "Jordan Avery",
  product: "premium",
  followers: { total: 48 },
  images: [],
  type: "user",
};

export function getDemoTopTracks(timeRange) {
  return TOP_TRACKS[timeRange].map((id) => TRACKS.get(id));
}

// same response bodies, in the same order, the dashboard fetches from /me,
// /me/top/tracks, /me/top/artists, /me/playlists and /me/player/recently-played
export function getDemoResponses(timeRange) {
  return [
    DEMO_PROFILE,
    { items: getDemoTopTracks(timeRange) },
    { items: TOP_ARTISTS[timeRange].map(artistObject) },
    {
      items: PLAYLISTS.map(([name, total, cover], i) => ({
        id: `demo-playlist-${i + 1}`,
        name,
        images: image("albums", cover),
        tracks: { total },
        type: "playlist",
      })),
    },
    { items: recentlyPlayed() },
  ];
}
