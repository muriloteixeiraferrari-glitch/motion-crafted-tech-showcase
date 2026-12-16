import wholePhoto from "@/assets/altomex-clean.webp.asset.json";
import lightningPhoto from "@/assets/cabo-real-lightning.webp.asset.json";
import usbPhoto from "@/assets/cabo-real-usb.webp.asset.json";
import frontPhoto from "@/assets/cabo-frente.webp.asset.json";
import backPhoto from "@/assets/cabo-verso.webp.asset.json";

export const cablePhotos = [
  { image: wholePhoto.url, label: "Cabo inteiro", alt: "Cabo trançado preto enrolado com pontas USB-A e Lightning" },
  { image: lightningPhoto.url, label: "Lightning e USB-C", alt: "Detalhe da ponta Lightning e do adaptador USB-C abertos" },
  { image: usbPhoto.url, label: "USB-A e USB-C", alt: "Detalhe da ponta USB-A e do adaptador USB-C abertos" },
  { image: frontPhoto.url, label: "Embalagem · frente", alt: "Frente da embalagem do cabo 4 em 1 sem fundo" },
  { image: backPhoto.url, label: "Embalagem · verso", alt: "Verso da embalagem do cabo 4 em 1 sem fundo" },
];