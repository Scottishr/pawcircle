import labels from "./labels.json";
import type { PetInput } from "../ml/urgency";

export interface DemoPet {
  id: string; name: string; species: "dog" | "cat"; breed: string; img: string;
  shelter: string; rescuer: string; credit: string;
  story: string; input: PetInput;
}

const BREED: Record<string, string> = (() => {
  const o: Record<string, string> = {};
  (labels as any).breeds.dog.forEach(([k, v]: [number, string]) => (o["d" + k] = v));
  (labels as any).breeds.cat.forEach(([k, v]: [number, string]) => (o["c" + k] = v));
  return o;
})();
export const breedName = (species: "dog" | "cat", id: number) => BREED[(species === "dog" ? "d" : "c") + id] ?? "Unknown";

const base = (o: Partial<PetInput>): PetInput => ({
  species: "dog", name: "", ageMonths: 12, breed1: 307, breed2: 0, gender: 1, color1: 1, color2: 0, color3: 0,
  maturitySize: 2, furLength: 1, vaccinated: 1, dewormed: 1, sterilized: 2, health: 1, quantity: 1, fee: 0,
  state: 41326, videoAmt: 0, photoAmt: 3, description: "", ...o,
});

// Photos: Oxford-IIIT Pet Dataset (Parkhi et al., 2012), CC BY-SA 4.0 — used as illustrative demo photos only.
// All pets, shelters, stories and amounts are fictional.
export const DEMO_PETS: DemoPet[] = [
  {
    id: "p1", name: "Koko", species: "dog", breed: "Mixed Breed", img: "./pets/dog_mix_1.jpg", shelter: "Sunshine Paws Rescue, Selangor", rescuer: "Nurul A.",
    credit: "Custom editorial visual (fictional demo)", story: "Koko was found by a night guard at a construction site, hungry and limping. He's gentle, loves belly rubs and is slowly learning to trust people again.",
    input: base({ name: "Koko", species: "dog", breed1: 307, ageMonths: 42, gender: 1, color1: 2, color2: 4, maturitySize: 3, furLength: 2, vaccinated: 1, dewormed: 1, sterilized: 2, health: 2, photoAmt: 2, state: 41326,
      description: "Koko was rescued from a construction site in Rawang. He is gentle with people and other dogs, but shy at first. Needs a quiet home with a garden. He is still under treatment for a skin condition on his back leg." }),
  },
  {
    id: "p2", name: "Mochi", species: "cat", breed: "Bengal", img: "./pets/cat_bengal_1.jpg", shelter: "City Kitties KL", rescuer: "Farah R.",
    credit: "Custom editorial visual (fictional demo)", story: "Mochi is a playful Bengal mix who was surrendered by a family moving overseas. She needs space to climb, scratch and show off her spots.",
    input: base({ name: "Mochi", species: "cat", breed1: 247, ageMonths: 30, gender: 2, color1: 3, color2: 2, maturitySize: 2, furLength: 1, vaccinated: 1, dewormed: 1, sterilized: 1, health: 1, photoAmt: 5, videoAmt: 1, state: 41401,
      description: "Mochi is a curious, high-energy Bengal. She loves to play, talk and climb. Good with other cats after a slow introduction. Looking for an indoor home with a cat tree and lots of interaction." }),
  },
  {
    id: "p3", name: "Bubu", species: "cat", breed: "Tuxedo", img: "./pets/cat_tuxedo_1.jpg", shelter: "City Kitties KL", rescuer: "Farah R.",
    credit: "Custom editorial visual (fictional demo)", story: "Bubu is an elderly gentleman who arrived as a stray with a dental infection. He's now recovering, sleeps a lot and purrs the moment you sit down.",
    input: base({ name: "Bubu", species: "cat", breed1: 306, ageMonths: 132, gender: 1, color1: 1, color2: 7, maturitySize: 2, furLength: 1, vaccinated: 1, dewormed: 1, sterilized: 1, health: 3, photoAmt: 1, state: 41401,
      description: "Bubu is a senior tuxedo cat (about 11 years). Recovering from dental surgery, needs soft food and a calm indoor home. He is affectionate and low-maintenance, but may need ongoing vet visits." }),
  },
  {
    id: "p4", name: "Simba", species: "dog", breed: "Mixed Breed", img: "./pets/dog_mix_2.jpg", shelter: "Mangrove Rescue, Penang", rescuer: "Wei Jie L.",
    credit: "Custom editorial visual (fictional demo)", story: "Simba was one of a litter of six found in a drain after a storm. Five were adopted quickly; Simba is still waiting. He's now a happy teenager who is slightly unsure around new people.",
    input: base({ name: "Simba", species: "dog", breed1: 307, ageMonths: 20, gender: 1, color1: 3, color2: 0, maturitySize: 3, furLength: 1, vaccinated: 1, dewormed: 1, sterilized: 2, health: 1, photoAmt: 2, state: 41327,
      description: "Simba is a playful mixed-breed dog, about 20 months old. He is energetic and friendly with adults, but a little nervous around children. Needs an active home with daily walks and training." }),
  },
  {
    id: "p5", name: "Luna", species: "cat", breed: "Domestic Medium Hair", img: "./pets/cat_dmh_1.jpg", shelter: "Mangrove Rescue, Penang", rescuer: "Wei Jie L.",
    credit: "Custom editorial visual (fictional demo)", story: "Luna was born in a colony of community cats behind a hawker centre. She's shy and hides from strangers, but becomes a lap cat once she trusts you.",
    input: base({ name: "Luna", species: "cat", breed1: 265, ageMonths: 18, gender: 2, color1: 6, color2: 7, maturitySize: 1, furLength: 2, vaccinated: 1, dewormed: 1, sterilized: 1, health: 1, photoAmt: 1, state: 41327,
      description: "Luna is a shy, fluffy young cat from a community-cat colony. She needs a patient adopter who will let her settle in slowly. Spayed, vaccinated, litter trained." }),
  },
  {
    id: "p6", name: "Rex", species: "dog", breed: "Siberian Husky", img: "./pets/dog_husky_1.jpg", shelter: "Sunshine Paws Rescue, Selangor", rescuer: "Nurul A.",
    credit: "Custom editorial visual (fictional demo)", story: "Rex was surrendered when his owner relocated. He's a big, vocal husky who needs daily exercise and a cool place to nap. He's already been with us for months.",
    input: base({ name: "Rex", species: "dog", breed1: 206, ageMonths: 54, gender: 1, color1: 6, color2: 7, maturitySize: 4, furLength: 3, vaccinated: 1, dewormed: 1, sterilized: 1, health: 1, photoAmt: 4, videoAmt: 1, state: 41326,
      description: "Rex is an adult Siberian Husky. He is very active, talkative and needs a home with air-conditioning or shade and a garden. He is neutered and up to date on vaccinations." }),
  },
  {
    id: "p7", name: "Coco", species: "dog", breed: "Mixed Breed", img: "./pets/dog_mix_3.jpg", shelter: "Sunshine Paws Rescue, Selangor", rescuer: "Nurul A.",
    credit: "Custom editorial visual (fictional demo)", story: "Coco has been waiting the longest of any dog in our kennel. She is blind in one eye, which scares some adopters away, but she is the most loyal companion you could ask for.",
    input: base({ name: "Coco", species: "dog", breed1: 307, ageMonths: 96, gender: 2, color1: 2, color2: 5, maturitySize: 2, furLength: 1, vaccinated: 1, dewormed: 1, sterilized: 1, health: 4, photoAmt: 1, state: 41326,
      description: "Coco is a senior mixed-breed dog, blind in her left eye. She is calm, house-trained and very affectionate. She needs a quiet home and regular eye checkups. She has been at the shelter for a long time." }),
  },
  {
    id: "p8", name: "Pudding", species: "cat", breed: "Scottish Fold", img: "./pets/cat_fold_1.jpg", shelter: "City Kitties KL", rescuer: "Hana S.",
    credit: "Custom editorial visual (fictional demo)", story: "Pudding is a young Scottish Fold who came from a backyard breeder. She has a lot of love to give and needs a home that understands the breed's joint-health needs.",
    input: base({ name: "Pudding", species: "cat", breed1: 290, ageMonths: 14, gender: 2, color1: 5, color2: 0, maturitySize: 1, furLength: 2, vaccinated: 1, dewormed: 1, sterilized: 1, health: 1, photoAmt: 4, videoAmt: 1, state: 41401,
      description: "Pudding is a sweet Scottish Fold cat. She is friendly, loves being brushed and sleeps on your lap. She may be prone to joint issues, so a home with a low climbing setup is ideal." }),
  },
  {
    id: "p9", name: "Bruno", species: "dog", breed: "Mixed Breed", img: "./pets/dog_mix_4.jpg", shelter: "Mangrove Rescue, Penang", rescuer: "Wei Jie L.",
    credit: "Custom editorial visual (fictional demo)", story: "Bruno was a working farm dog who lost his job when the farm closed. He is strong and steady, and loves a job: fetch, long walks, guarding a yard.",
    input: base({ name: "Bruno", species: "dog", breed1: 307, ageMonths: 66, gender: 1, color1: 2, color2: 1, maturitySize: 4, furLength: 1, vaccinated: 1, dewormed: 1, sterilized: 1, health: 1, photoAmt: 3, state: 41327,
      description: "Bruno is a strong, confident mixed-breed dog from a farm. He is loyal, good on a lead and protective of his territory. He needs an experienced owner and a house with a fenced yard." }),
  },
  {
    id: "p10", name: "Mimi", species: "cat", breed: "Bengal", img: "./pets/cat_bengal_2.jpg", shelter: "City Kitties KL", rescuer: "Hana S.",
    credit: "Custom editorial visual (fictional demo)", story: "Mimi is a graceful Bengal mix who loves high places. She was found alone in a carpark and is still learning that not every human is scary.",
    input: base({ name: "Mimi", species: "cat", breed1: 247, ageMonths: 24, gender: 2, color1: 2, color2: 3, maturitySize: 2, furLength: 1, vaccinated: 1, dewormed: 1, sterilized: 2, health: 1, photoAmt: 1, state: 41401,
      description: "Mimi is a sleek Bengal-type cat found alone in a car park. She is wary of strangers but playful with toys. Not yet spayed. Needs an experienced indoor cat owner." }),
  },
  {
    id: "p11", name: "Rani", species: "dog", breed: "Mixed Breed", img: "./pets/dog_mix_5.jpg", shelter: "Sunshine Paws Rescue, Selangor", rescuer: "Nurul A.",
    credit: "Custom editorial visual (fictional demo)", story: "Rani is a gentle girl who came to us pregnant and gave birth to six puppies. All puppies have found homes; now it is her turn. She's house-trained and loves company.",
    input: base({ name: "Rani", species: "dog", breed1: 307, ageMonths: 36, gender: 2, color1: 4, color2: 5, maturitySize: 2, furLength: 1, vaccinated: 1, dewormed: 1, sterilized: 1, health: 1, photoAmt: 3, videoAmt: 1, state: 41326,
      description: "Rani is a sweet, affectionate mixed-breed dog and a loving mother. She is spayed, vaccinated, house-trained and gets along with children. She is calm and would suit a family." }),
  },
  {
    id: "p12", name: "Tiger", species: "cat", breed: "Tabby", img: "./pets/cat_tiger_1.jpg", shelter: "Mangrove Rescue, Penang", rescuer: "Hana S.",
    credit: "Custom editorial visual (fictional demo)", story: "Tiger is a handsome tabby who patrols our office and supervises every volunteer. He's been with us for nearly two years and has become our unofficial mascot.",
    input: base({ name: "Tiger", species: "cat", breed1: 300, ageMonths: 84, gender: 1, color1: 3, color2: 2, maturitySize: 2, furLength: 1, vaccinated: 1, dewormed: 1, sterilized: 1, health: 1, photoAmt: 2, state: 41327,
      description: "Tiger is an independent, confident tabby cat. He enjoys company on his own terms, is litter-trained and neutered. He would do best as an only cat in a quiet home." }),
  },
];

export const petFromDemo = (d: DemoPet) => ({ input: d.input, img: d.img });
