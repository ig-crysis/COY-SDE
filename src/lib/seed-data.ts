import "server-only"; // seed data includes who liked whom; it must never reach the browser bundle
import { CURRENT_USER, CURRENT_USER_ID } from "./current-user";
import type { PublicProfile, SwipeDirection } from "./types";

export { CURRENT_USER, CURRENT_USER_ID };

type SeedProfile = Omit<PublicProfile, "photo"> & {
  /** Placeholder portrait id on pravatar.cc. */
  img: number;
  /** How this person has already swiped on the current user, if at all. */
  swipedOnMe?: SwipeDirection;
};

const SEED: SeedProfile[] = [
  { id: "p01", name: "Aanya", age: 21, img: 16, location: "Miranda House, DU", bio: "Sunsets, sitcom reruns and overpriced coffee.", interests: ["Photography", "Friends reruns", "Coffee"], swipedOnMe: "like" },
  { id: "p02", name: "Rohan", age: 23, img: 12, location: "IIT Delhi", bio: "Building a robot that makes chai. It mostly spills it.", interests: ["Robotics", "Chai", "Football"] },
  { id: "p03", name: "Ishita", age: 22, img: 5, location: "Gurgaon", bio: "Product designer by day, salsa dancer by night.", interests: ["Design", "Salsa", "Travel"] },
  { id: "p04", name: "Kabir", age: 24, img: 59, location: "Noida", bio: "Will trade memes for momos.", interests: ["Memes", "Momos", "Gaming"], swipedOnMe: "like" },
  { id: "p05", name: "Meera", age: 20, img: 10, location: "Lady Shri Ram College", bio: "Debater. I will win the argument about pineapple on pizza.", interests: ["Debate", "Pizza", "Poetry"] },
  { id: "p06", name: "Arjun", age: 25, img: 13, location: "Bengaluru", bio: "Weekend trekker, weekday debugger.", interests: ["Trekking", "Coding", "Indie music"], swipedOnMe: "pass" },
  { id: "p07", name: "Saanvi", age: 22, img: 26, location: "Ashoka University", bio: "Library regular. Ask me for a book rec.", interests: ["Books", "Theatre", "Baking"], swipedOnMe: "like" },
  { id: "p08", name: "Vihaan", age: 21, img: 8, location: "SRCC, DU", bio: "Finance bro who secretly paints.", interests: ["Painting", "Markets", "Cricket"] },
  { id: "p09", name: "Diya", age: 23, img: 41, location: "Mumbai", bio: "Marine drive walks and spontaneous road trips.", interests: ["Road trips", "Bollywood", "Street food"] },
  { id: "p10", name: "Aditya", age: 22, img: 53, location: "BITS Pilani", bio: "Hackathon addict. 3 wins, 14 all-nighters.", interests: ["Hackathons", "Startups", "Badminton"], swipedOnMe: "like" },
  { id: "p11", name: "Kiara", age: 24, img: 24, location: "Gurgaon", bio: "Dog mom to a very dramatic beagle.", interests: ["Dogs", "Yoga", "Brunch"] },
  { id: "p12", name: "Reyansh", age: 23, img: 55, location: "Delhi", bio: "Guitar, gym and Gulzar.", interests: ["Guitar", "Fitness", "Urdu poetry"] },
  { id: "p13", name: "Anika", age: 21, img: 47, location: "NIFT Delhi", bio: "Thrift store treasure hunter.", interests: ["Fashion", "Thrifting", "K-dramas"], swipedOnMe: "like" },
  { id: "p14", name: "Ayaan", age: 26, img: 60, location: "Hyderabad", bio: "Biryani critic. Strong opinions, loosely held.", interests: ["Food", "Cooking", "F1"] },
  { id: "p15", name: "Navya", age: 22, img: 49, location: "Jaipur", bio: "Classical dancer learning to code.", interests: ["Kathak", "Python", "Heritage walks"], swipedOnMe: "pass" },
  { id: "p16", name: "Dhruv", age: 24, img: 18, location: "Gurgaon", bio: "Consultant. I make slides about slides.", interests: ["Running", "Podcasts", "Coffee"], swipedOnMe: "like" },
  { id: "p17", name: "Tara", age: 23, img: 27, location: "Pune", bio: "Astronomy nerd. Let's go stargazing.", interests: ["Astronomy", "Camping", "Sci-fi"] },
  { id: "p18", name: "Vivaan", age: 20, img: 15, location: "Amity University", bio: "First-year film student with big dreams.", interests: ["Films", "Editing", "Anime"] },
  { id: "p19", name: "Myra", age: 25, img: 32, location: "Chandigarh", bio: "Doctor in training. Fluent in sarcasm.", interests: ["Medicine", "Swimming", "Stand-up"], swipedOnMe: "like" },
  { id: "p20", name: "Ishaan", age: 22, img: 52, location: "IIIT Delhi", bio: "Competitive programmer. Ask me about segment trees.", interests: ["CP", "Chess", "Lo-fi"] },
  { id: "p21", name: "Avni", age: 21, img: 23, location: "Hindu College, DU", bio: "History major who knows every Delhi monument.", interests: ["History", "Sketching", "Chai"] },
  { id: "p22", name: "Krish", age: 23, img: 14, location: "Gurgaon", bio: "Startup ops. I fix things nobody else wants to.", interests: ["Startups", "Cycling", "Board games"] },
  { id: "p23", name: "Riya", age: 24, img: 31, location: "Kolkata", bio: "Rosogolla loyalist and Tagore fan.", interests: ["Music", "Literature", "Sweets"], swipedOnMe: "like" },
  { id: "p24", name: "Atharv", age: 22, img: 56, location: "VIT Vellore", bio: "Drummer in a band you haven't heard of yet.", interests: ["Drums", "Concerts", "Skateboarding"] },
  { id: "p25", name: "Pari", age: 20, img: 45, location: "Christ University", bio: "Psychology student. Yes, I'm analysing you.", interests: ["Psychology", "Journaling", "Cafes"] },
  { id: "p26", name: "Shaurya", age: 25, img: 51, location: "Delhi", bio: "Lawyer who argues less than you'd think.", interests: ["Law", "Tennis", "Jazz"] },
  { id: "p27", name: "Zara", age: 23, img: 36, location: "Gurgaon", bio: "Marketing at a D2C brand. Will make you a playlist.", interests: ["Marketing", "Playlists", "Pilates"] },
  { id: "p28", name: "Aarush", age: 21, img: 57, location: "DTU", bio: "Formula Student team. I speak fluent torque.", interests: ["Cars", "Engineering", "Gym"], swipedOnMe: "like" },
  { id: "p29", name: "Sara", age: 22, img: 29, location: "Goa", bio: "Surfing badly but enthusiastically.", interests: ["Surfing", "Beaches", "Photography"] },
  { id: "p30", name: "Yash", age: 24, img: 61, location: "Ahmedabad", bio: "Garba champion three years running.", interests: ["Dance", "Food", "Startups"] },
  { id: "p31", name: "Nisha", age: 23, img: 48, location: "Gurgaon", bio: "Data analyst. I will chart our compatibility.", interests: ["Data", "Hiking", "Sudoku"] },
  { id: "p32", name: "Kartik", age: 22, img: 68, location: "Manipal", bio: "Med student, part-time stand-up comic.", interests: ["Comedy", "Medicine", "Football"] },
];

function toPublic(seed: SeedProfile): PublicProfile {
  const { img, ...rest } = seed;
  delete rest.swipedOnMe;
  return { ...rest, photo: `https://i.pravatar.cc/600?img=${img}` };
}

export const SEED_PROFILES: PublicProfile[] = SEED.map(toPublic);

/** Swipes other people made on the current user before the demo starts. */
export const SEED_INBOUND_SWIPES: { swiperId: string; direction: SwipeDirection }[] = SEED.filter(
  (p) => p.swipedOnMe,
).map((p) => ({ swiperId: p.id, direction: p.swipedOnMe! }));
