import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

async function main() {
  // Categories
  const mini = await prisma.category.upsert({ where: { slug: 'mini' }, update: {}, create: { name: 'Mini', slug: 'mini' } });
  const plushie = await prisma.category.upsert({ where: { slug: 'plushie' }, update: {}, create: { name: 'Plushie', slug: 'plushie' } });

  // Products (slugs match original prototype)
  const products = [
    { slug: 'mini-travis-scott', title: 'mini Travis Scott', subtitle: null, price: 2990, oldPrice: null, stock: 10, isNew: false, categoryId: mini.id },
    { slug: 'mini-kai-angel', title: 'mini Kai Angel', subtitle: 'Доступно 3 варианта расцветки волос', price: 2490, oldPrice: 2990, stock: 3, isNew: false, categoryId: mini.id },
    { slug: 'mini-9mice', title: 'mini 9mice', subtitle: null, price: 2490, oldPrice: 2990, stock: 5, isNew: true, categoryId: mini.id },
    { slug: 'mini-unki', title: 'mini Unki', subtitle: null, price: 2490, oldPrice: null, stock: 7, isNew: false, categoryId: mini.id },
    { slug: 'plushie-2hollis', title: 'plushie 2hollis', subtitle: null, price: 4990, oldPrice: null, stock: 4, isNew: true, categoryId: plushie.id },
    { slug: 'plushie-unki', title: 'plushie Unki', subtitle: null, price: 3990, oldPrice: null, stock: 6, isNew: false, categoryId: plushie.id },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        ...p,
        description: 'Мягкая игрушка-плюш. Высота 20 см. Материал: плюш, холлофайбер. Ручная работа.',
        images: {
          create: [{ url: '/uploads/placeholder.jpg', sortOrder: 0, isPrimary: true }],
        },
      },
    });
  }

  // Admin user
  const adminHash = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@accidentworldwide.ru' },
    update: {},
    create: {
      email: 'admin@accidentworldwide.ru',
      passwordHash: adminHash,
      name: 'Admin',
      role: 'ADMIN',
    },
  });

  console.log('Seed complete');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
