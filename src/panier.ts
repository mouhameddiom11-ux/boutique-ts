import type { LignePanier, Produit } from "./types.ts";

// Ces fonctions ne modifient jamais le tableau reçu : elles en renvoient un nouveau.

export function ajouterAuPanier(panier: LignePanier[], produit: Produit): LignePanier[] {
  const ligneExistante = panier.find((ligne) => ligne.produit.id === produit.id);
  if (!ligneExistante) {
    if (produit.stock <= 0) {
      return panier;
    }
    return [...panier, { produit, quantite: 1 }];
  }
  if (ligneExistante.quantite >= produit.stock) {
    return panier;
  }
  return panier.map((ligne) =>
    ligne.produit.id === produit.id ? { ...ligne, quantite: ligne.quantite + 1 } : ligne,
  );
}

export function retirerDuPanier(panier: LignePanier[], idProduit: number): LignePanier[] {
  return panier.filter((ligne) => ligne.produit.id !== idProduit);
}

export function modifierQuantite(
  panier: LignePanier[],
  idProduit: number,
  variation: 1 | -1,
): LignePanier[] {
  return panier.flatMap((ligne) => {
    if (ligne.produit.id !== idProduit) {
      return [ligne];
    }

    const nouvelleQuantite = ligne.quantite + variation;
    if (nouvelleQuantite <= 0) {
      return [];
    }
    if (variation === 1 && nouvelleQuantite > ligne.produit.stock) {
      return [ligne];
    }
    return [{ ...ligne, quantite: nouvelleQuantite }];
  });
}

export function nombreArticles(panier: LignePanier[]): number {
  return panier.reduce((total, ligne) => total + ligne.quantite, 0);
}

export function totalPanier(panier: LignePanier[]): number {
  return panier.reduce((total, ligne) => total + ligne.produit.prix * ligne.quantite, 0);
}
