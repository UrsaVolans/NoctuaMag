import { LivingPhoto as Photo } from "~/components/LivingPhoto";

const SRC =
  "https://images.unsplash.com/photo-1769006352025-1a429e69398f?w=1600&q=70&fm=jpg&fit=crop";

export function LivingPhoto() {
  return (
    <Photo
      src={SRC}
      alt="Туманный лес, лучи сквозь деревья"
      credit={
        <>
          Фото:{" "}
          <a href="https://unsplash.com/photos/misty-forest-with-sunbeams-filtering-through-trees-8xkImX3so8U">
            Pascal Debrunner, Unsplash
          </a>
        </>
      }
    />
  );
}
