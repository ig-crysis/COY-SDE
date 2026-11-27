import type { PublicProfile } from "./types";

/** The single logged-in user for this demo (no auth, per the brief). */
export const CURRENT_USER_ID = "u_me";

export const CURRENT_USER: PublicProfile = {
  id: CURRENT_USER_ID,
  name: "You",
  age: 22,
  photo: "https://randomuser.me/api/portraits/lego/1.jpg",
  bio: "Trying out Coy Discover.",
  location: "Gurgaon",
  interests: ["Music", "Startups", "Chai"],
};
