import sharp from 'sharp';

const origem = 'public/favicon.svg';
const { width } = await sharp(origem).metadata();
const density = (72 * 1024) / width; // desenha o SVG em alta resolução

for (const tamanho of [180, 192, 512]) {
  await sharp(origem, { density })
    .resize(tamanho, tamanho, { fit: 'contain', background: '#ffffff' })
    .flatten({ background: '#ffffff' })
    .png()
    .toFile(`public/icone-${tamanho}.png`);
}