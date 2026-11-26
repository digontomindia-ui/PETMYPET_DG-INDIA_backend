/**
 * Seed dummy marketplace products and approved lost-and-found posts so the frontend has data to
 * render on GET /products and GET /lost-and-found. Idempotent: if the dummy products already exist
 * it does nothing, so it's safe to run more than once and against a live database.
 *
 * Reads MONGO_URI from the environment.
 *
 * Local dev:   npm run seed-dummy
 * Production:  node dist/common/database/seed-dummy-marketplace.js
 */
import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from './mongoose.js';
import { ROLES } from '../constants/roles.js';
import { UserModel } from '../../modules/users/user.schema.js';
import { ProductModel } from '../../modules/marketplace/product.schema.js';
import { PRODUCT_CATEGORIES } from '../../modules/marketplace/product.constants.js';
import { LostAndFoundModel } from '../../modules/lost-and-found/lost-and-found.schema.js';
import {
  APPROVAL_STATUSES,
  LOST_AND_FOUND_STATUSES,
  LOST_AND_FOUND_TYPES,
} from '../../modules/lost-and-found/lost-and-found.constants.js';

const img = (key: string): string => `https://picsum.photos/seed/${key}/600/600`;

const PRODUCTS = [
  { sku: 'DUMMY-FOOD-001', name: 'Premium Adult Dog Food 3kg', category: PRODUCT_CATEGORIES.FOOD, price: 1299, mrp: 1599, stock: 40, description: 'Chicken & rice, complete nutrition for adult dogs.' },
  { sku: 'DUMMY-FOOD-002', name: 'Kitten Dry Food 1.2kg', category: PRODUCT_CATEGORIES.FOOD, price: 749, mrp: 899, stock: 60, description: 'Ocean fish recipe for growing kittens.' },
  { sku: 'DUMMY-TOYS-001', name: 'Durable Rubber Chew Toy', category: PRODUCT_CATEGORIES.TOYS, price: 299, mrp: 499, stock: 100, description: 'Tough chew toy for aggressive chewers.' },
  { sku: 'DUMMY-ACC-001', name: 'Adjustable Nylon Collar (M)', category: PRODUCT_CATEGORIES.ACCESSORIES, price: 349, mrp: 499, stock: 80, description: 'Padded collar with a quick-release buckle.' },
  { sku: 'DUMMY-GROOM-001', name: 'Oatmeal Pet Shampoo 500ml', category: PRODUCT_CATEGORIES.GROOMING_SUPPLIES, price: 449, mrp: 599, stock: 50, description: 'Gentle, soap-free shampoo for sensitive skin.' },
  { sku: 'DUMMY-PHARM-001', name: 'Tick & Flea Spot-On (Dogs 10-20kg)', category: PRODUCT_CATEGORIES.PHARMACY, price: 399, mrp: 549, stock: 70, description: 'Monthly tick and flea protection.' },
  { sku: 'DUMMY-ACC-002', name: 'Stainless Steel Food Bowl', category: PRODUCT_CATEGORIES.ACCESSORIES, price: 249, mrp: 399, stock: 120, description: 'Non-slip base, dishwasher safe.' },
  { sku: 'DUMMY-TOYS-002', name: 'Catnip Feather Wand', category: PRODUCT_CATEGORIES.TOYS, price: 199, mrp: 299, stock: 90, description: 'Interactive feather teaser with catnip.' },
];

const LOST_AND_FOUND = [
  { type: LOST_AND_FOUND_TYPES.LOST, petName: 'Bruno', species: 'Dog', breed: 'Labrador', age: '3 years', rewardAmount: 5000, description: 'Golden Labrador, friendly, wearing a blue collar. Last seen near Park Street.', coordinates: [88.3639, 22.5726] as [number, number], contactPhone: '+919800000001' },
  { type: LOST_AND_FOUND_TYPES.LOST, petName: 'Mittens', species: 'Cat', breed: 'Persian', age: '2 years', rewardAmount: 2000, description: 'White Persian cat, very shy. Missing from Salt Lake Sector 5.', coordinates: [88.42, 22.58] as [number, number], contactPhone: '+919800000002' },
  { type: LOST_AND_FOUND_TYPES.FOUND, petName: '', species: 'Dog', breed: 'Indie', age: 'Adult', rewardAmount: null, description: 'Found a brown street dog with a red collar near Howrah Bridge. Well-behaved.', coordinates: [88.3426, 22.5853] as [number, number], contactPhone: '+919800000003' },
  { type: LOST_AND_FOUND_TYPES.LOST, petName: 'Coco', species: 'Dog', breed: 'Pomeranian', age: '1 year', rewardAmount: 3000, description: 'Small white Pomeranian, answers to Coco. Lost near New Town.', coordinates: [88.4636, 22.58] as [number, number], contactPhone: '+919800000004' },
  { type: LOST_AND_FOUND_TYPES.FOUND, petName: '', species: 'Cat', breed: 'Tabby', age: 'Kitten', rewardAmount: null, description: 'Found a tabby kitten near Gariahat market. Looking for the owner.', coordinates: [88.3639, 22.52] as [number, number], contactPhone: '+919800000005' },
];

async function main(): Promise<void> {
  await connectDatabase();

  const alreadySeeded = await ProductModel.findOne({ sku: 'DUMMY-FOOD-001' }, null, {
    includeDeleted: true,
  }).exec();
  if (alreadySeeded) {
    console.log('Dummy marketplace data already present — nothing to do.');
    await disconnectDatabase();
    return;
  }

  const products = await ProductModel.create(
    PRODUCTS.map((p, i) => ({
      name: p.name,
      description: p.description,
      category: p.category,
      price: p.price,
      mrp: p.mrp,
      stock: p.stock,
      sku: p.sku,
      images: [img(`product-${i}`)],
      isActive: true,
    })),
  );
  console.log(`Created ${products.length} dummy product(s).`);

  // Lost-and-found posts need a reporter user; reuse any existing USER, else create a placeholder.
  const reporter =
    (await UserModel.findOne({ role: ROLES.USER }).exec()) ??
    (await UserModel.create({
      role: ROLES.USER,
      name: 'Community Reporter',
      phone: '+919800000000',
      isVerified: true,
    }));

  const posts = await LostAndFoundModel.create(
    LOST_AND_FOUND.map((l, i) => ({
      reporterId: reporter._id,
      type: l.type,
      petName: l.petName,
      species: l.species,
      breed: l.breed,
      age: l.age,
      rewardAmount: l.rewardAmount,
      description: l.description,
      photoUrls: [img(`lostfound-${i}`)],
      lastSeenLocation: { type: 'Point', coordinates: l.coordinates },
      contactPhone: l.contactPhone,
      status: LOST_AND_FOUND_STATUSES.ACTIVE,
      // APPROVED so it appears on the public GET /lost-and-found (default would be PENDING).
      approvalStatus: APPROVAL_STATUSES.APPROVED,
    })),
  );
  console.log(`Created ${posts.length} approved lost-and-found post(s).`);

  console.log('Done. GET /products and GET /lost-and-found will now return data.');
  await disconnectDatabase();
}

main().catch((err: unknown) => {
  console.error('Failed to seed dummy marketplace data:', err);
  process.exit(1);
});
