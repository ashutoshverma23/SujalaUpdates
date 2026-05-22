import 'dotenv/config';
import { db } from './connection.js';
import { products, productVariants, lengths, widths, types, prices } from './schema.js';

async function seedSilverBlack() {
  console.log('Seeding Silver - Black Mulch Film...');

  try {
    // 1. Insert Product
    const insertedProducts = await db.insert(products).values([
      { name: 'Silver - Black Mulch Film', category: 'Mulch Film' },
    ]).returning();
    const sbProductId = insertedProducts[0].id;
    console.log('✅ Product inserted. ID:', sbProductId);

    // 2. Insert Variants
    const insertedVariants = await db.insert(productVariants).values([
      { productId: sbProductId, name: 'Sujala 3' },
      { productId: sbProductId, name: 'Sujala 5' },
      { productId: sbProductId, name: 'Sujala 7' },
      { productId: sbProductId, name: 'Sujala 10' },
      { productId: sbProductId, name: 'Sujala 12' },
      { productId: sbProductId, name: 'Sujala Melon' },
      { productId: sbProductId, name: 'Onion / Garlic' },
    ]).returning();
    console.log('✅ Variants inserted.');

    // Fetch dependencies for IDs
    const allLengths = await db.select().from(lengths);
    const allWidths = await db.select().from(widths);
    const allTypes = await db.select().from(types);

    const lMap: any = {};
    allLengths.forEach(l => lMap[l.valueM] = l.id);

    const wMap: any = {};
    allWidths.forEach(w => wMap[w.valueMm] = w.id);

    const tMap: any = {};
    allTypes.forEach(t => tMap[t.name] = t.id);

    const vMap: any = {};
    insertedVariants.forEach(v => vMap[v.name] = v.id);

    const lenKeys = [300, 365, 400, 500, 800];
    const typeKeys = ['PLAIN', 'HOLE PUNCH'];

    // Data structure from original seed-prices.ts
    const priceData: any = {
      'Sujala 3': {
        915:  [720, 775, 860, 915, 1020, 1075, 1100, 1175, 1735, 1835],
        1000: [785, 840, 935, 990, 1115, 1170, 1200, 1275, 1895, 1995],
        1200: [930, 985, 1095, 1150, 1265, 1320, 1450, 1525, 2235, 2335],
      },
      'Sujala 5': {
        750:  [null, null, 800, 855, 880, 935, null, null, 1595, 1695],
        915:  [810, 865, 955, 1010, 1040, 1095, 1240, 1315, 1960, 2060],
        1000: [890, 945, 1045, 1100, 1140, 1195, 1355, 1430, 2140, 2240],
        1200: [1045, 1100, 1265, 1320, 1355, 1410, 1730, 1805, 2545, 2645],
      },
      'Sujala 7': {
        750:  [null, null, 915, 970, 1005, 1060, null, null, 1870, 1970],
        915:  [940, 995, 1055, 1110, 1225, 1280, 1490, 1565, 2320, 2420],
        1000: [1030, 1085, 1155, 1210, 1340, 1395, 1630, 1705, 2535, 2635],
        1200: [1220, 1275, 1450, 1505, 1605, 1660, 1955, 2030, 3035, 3135],
        1500: [null, null, null, null, 2245, null, 2805, null, 4385, null],
      },
      'Sujala 10': {
        750:  [null, null, 1210, 1265, 1325, 1380, null, null, 2445, 2545],
        915:  [1195, 1250, 1430, 1485, 1550, 1605, 1915, 1990, 2985, 3085],
        1000: [1305, 1360, 1565, 1620, 1690, 1745, 2090, 2165, 3260, 3360],
        1200: [1555, 1610, 1865, 1920, 2050, 2105, 2495, 2570, 3905, 4005],
        1500: [null, null, null, null, 2640, null, 3185, null, 4790, null],
      },
      'Sujala 12': {
        1000: [1540, 1595, 1875, 1930, 2050, 2105, 2485, 2560, 4090, 4190],
        1200: [1840, 1895, 2235, 2290, 2410, 2465, 3010, 3085, 4710, 4810],
        1500: [null, null, null, null, 2970, null, 3690, null, 5815, null],
      },
      'Sujala Melon': {
        1000: [745, 800, 890, 945, 1055, 1110, 1140, null, 1800, 1900],
        1200: [885, 940, 1040, 1095, 1200, 1255, 1375, null, 2120, 2220],
      },
      'Onion / Garlic': {
        1200: [null, null, null, 1300, null, 1400, null, 1675, null, 2750],
      }
    };

    const pricesToInsert: any[] = [];

    for (const [vName, wObj] of Object.entries(priceData)) {
      const vId = vMap[vName];
      if (!vId) continue;

      for (const [wMmStr, priceArr] of Object.entries(wObj as Record<string, number[]>)) {
        const wId = wMap[Number(wMmStr)];
        if (!wId) continue;

        let idx = 0;
        for (const lenVal of lenKeys) {
          for (const typeVal of typeKeys) {
            const price = priceArr[idx];
            if (price !== null && price !== undefined) {
              pricesToInsert.push({
                variantId: vId,
                widthId: wId,
                lengthId: lMap[lenVal],
                typeId: tMap[typeVal],
                price: price,
              });
            }
            idx++;
          }
        }
      }
    }

    console.log(`Inserting ${pricesToInsert.length} prices...`);
    
    // Insert in chunks to avoid query limits
    const chunkSize = 50;
    for (let i = 0; i < pricesToInsert.length; i += chunkSize) {
      const chunk = pricesToInsert.slice(i, i + chunkSize);
      await db.insert(prices).values(chunk);
    }

    console.log('✅ Silver - Black Mulch Film seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

seedSilverBlack();
