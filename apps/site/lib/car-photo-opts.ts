// Машины, у которых фото собраны не скриптом scripts/optimize-gen.mjs, а перенесены как есть со старого сайта:
// нет AVIF-версий, нет слоя с фарами (-lit) и только часть ракурсов. Карточка и сцена модели учитывают это и не просят несуществующие файлы.
export interface CarPhotoOpts { avif: boolean; lit: boolean; shots?: ("front" | "rear" | "side" | "interior")[] }

const OPTS: Record<string, CarPhotoOpts> = {
  // Jetour Dashing — возвращён 12.11.2026: кадр каталога со старого car-city.pro, ракурсы в фирменной ливрее сделаны в Higgsfield
  // по реальным фото модели (сбоку и сзади — «купейная» крыша, хромированная стойка, узкий фонарь во всю ширину), салон — со старого сайта.
  // Слой с фарами (-lit) собран по положению ходовых огней и фар этой машины.
  "jetour-dashing": { avif: true, lit: true, shots: ["front", "rear", "side", "interior"] },
  // Добавлены 17.11.2026: главное фото и ракурсы в фирменной ливрее сделаны в Higgsfield по реальным фото моделей (Preface — по фото машины парка).
  // Слой с фарами (-lit) собран по положению фар и ходовых огней каждой машины (17.11.2026); светлые версии фото выровнены по тёмной,
  // чтобы свет попадал в фары во всех темах. У X70 Plus нет салона, у Preface — вида сзади (не было надёжных фото модели).
  "chery-arrizo-8": { avif: true, lit: true, shots: ["front", "rear", "side", "interior"] },
  "jetour-x70-plus": { avif: true, lit: true, shots: ["front", "rear", "side"] },
  "geely-preface": { avif: true, lit: true, shots: ["front", "side", "interior"] },
  // Добавлен 10.12.2026: фото в фирменной ливрее сделаны в Higgsfield по фото машины парка, салон — реальное фото. Слой с фарами (-lit) собран по фарам и ходовым огням этой машины (10.12.2026).
  "geely-coolray": { avif: true, lit: true, shots: ["front", "rear", "side", "interior"] },
};

export const photoOpts = (slug: string): CarPhotoOpts => OPTS[slug] ?? { avif: true, lit: true };
