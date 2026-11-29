/**
 * Seed dummy Pet Companion candidates so GET /pet-companion/discover returns results.
 *
 * Discovery finds nearby OWNERS by their default-address location, then their companion-enabled
 * pets (owned by someone other than the caller). So this creates a few users whose default address
 * is near Digha (lat ~21.67, lng ~87.56 — the coordinates the frontend is testing with), each
 * owning one pet with `companionProfile.isEnabled: true`.
 *
 * Idempotent: if the dummy owners already exist it does nothing. Safe to run against a live DB.
 *
 * Reads MONGO_URI from the environment.
 *   Local dev:   npm run seed-dummy-companion
 *   Production:  node dist/common/database/seed-dummy-pet-companion.js
 */
import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from './mongoose.js';
import { ROLES } from '../constants/roles.js';
import { UserModel } from '../../modules/users/user.schema.js';
import { PetModel } from '../../modules/pets/pet.schema.js';
import {
  COMPANION_ACTIVITY_LEVELS,
  PET_GENDERS,
  PET_SPECIES,
} from '../../modules/pets/pet.constants.js';

const img = (key: string): string => `https://picsum.photos/seed/${key}/600/600`;

/** Phone of the first dummy owner — its presence means we've already seeded. */
const MARKER_PHONE = '+919770000001';

const COMPANION_PETS = [
  { phone: '+919770000001', owner: 'Riya Das', pet: 'Oreo', species: PET_SPECIES.DOG, breed: 'Beagle', gender: PET_GENDERS.MALE, coords: [87.56, 21.675] as [number, number], bio: 'Playful beagle who loves long beach walks.' },
  { phone: '+919770000002', owner: 'Arjun Ghosh', pet: 'Simba', species: PET_SPECIES.DOG, breed: 'Golden Retriever', gender: PET_GENDERS.MALE, coords: [87.554, 21.68] as [number, number], bio: 'Gentle golden, great with other dogs.' },
  { phone: '+919770000003', owner: 'Neha Roy', pet: 'Luna', species: PET_SPECIES.CAT, breed: 'Siamese', gender: PET_GENDERS.FEMALE, coords: [87.565, 21.67] as [number, number], bio: 'Curious Siamese looking for calm friends.' },
  { phone: '+919770000004', owner: 'Dev Sarkar', pet: 'Rocky', species: PET_SPECIES.DOG, breed: 'Indie', gender: PET_GENDERS.MALE, coords: [87.55, 21.69] as [number, number], bio: 'Energetic indie, always up for a playdate.' },
  { phone: '+919770000005', owner: 'Ishita Dutta', pet: 'Bella', species: PET_SPECIES.DOG, breed: 'Pomeranian', gender: PET_GENDERS.FEMALE, coords: [87.57, 21.665] as [number, number], bio: 'Tiny pom with a big personality.' },
  { phone: '+919770000006', owner: 'Karan Bose', pet: 'Max', species: PET_SPECIES.DOG, breed: 'Labrador', gender: PET_GENDERS.MALE, coords: [87.545, 21.685] as [number, number], bio: 'Friendly lab, loves running on the sand.' },
];

async function main(): Promise<void> {
  await connectDatabase();

  const existing = await UserModel.findOne({ phone: MARKER_PHONE }, null, {
    includeDeleted: true,
  }).exec();
  if (existing) {
    console.log('Dummy pet-companion data already present — nothing to do.');
    await disconnectDatabase();
    return;
  }

  let created = 0;
  for (const [i, c] of COMPANION_PETS.entries()) {
    const owner = await UserModel.create({
      role: ROLES.USER,
      name: c.owner,
      phone: c.phone,
      isVerified: true,
      addresses: [
        {
          label: 'Home',
          addressLine1: 'Near Digha Beach',
          city: 'Digha',
          state: 'West Bengal',
          postalCode: '721428',
          country: 'India',
          location: { type: 'Point', coordinates: c.coords },
          isDefault: true,
        },
      ],
    });

    await PetModel.create({
      ownerId: owner._id,
      name: c.pet,
      species: c.species,
      breed: c.breed,
      gender: c.gender,
      avatarUrl: img(`companion-${i}`),
      galleryUrls: [img(`companion-${i}-a`), img(`companion-${i}-b`)],
      companionProfile: {
        isEnabled: true,
        bio: c.bio,
        activityLevel: COMPANION_ACTIVITY_LEVELS.HIGH,
        neutered: true,
        personalityTraits: ['Friendly', 'Playful'],
        interests: ['Beach walks', 'Playdates'],
        lookingFor: ['Playmate'],
      },
    });
    created += 1;
  }

  console.log(`Created ${created} companion-enabled pets (with owners) near Digha.`);
  console.log('GET /pet-companion/discover (lat ~21.67, lng ~87.56) will now return candidates.');
  await disconnectDatabase();
}

main().catch((err: unknown) => {
  console.error('Failed to seed dummy pet-companion data:', err);
  process.exit(1);
});
