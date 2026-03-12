// ============================================================
// Product & ProductCatalog Classes
// ============================================================

import { IProduct } from "../types.js";
import { LinkedList } from "../data-structures/LinkedList.js";
import { IdGenerator } from "../utils/IdGenerator.js";

export class Product implements IProduct {
  public readonly id: string;
  public name: string;
  public description: string;
  public unitPrice: number;
  public stock: number;
  public category: string;

  constructor(
    name: string,
    description: string,
    unitPrice: number,
    stock: number,
    category: string
  ) {
    this.id = IdGenerator.generate("PROD");
    this.name = name;
    this.description = description;
    this.unitPrice = unitPrice;
    this.stock = stock;
    this.category = category;
  }

  public isInStock(quantity: number = 1): boolean {
    return this.stock >= quantity;
  }

  public reduceStock(quantity: number): void {
    if (!this.isInStock(quantity)) {
      throw new Error(`Insufficient stock for product: ${this.name}`);
    }
    this.stock -= quantity;
  }

  public toJSON(): IProduct {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      unitPrice: this.unitPrice,
      stock: this.stock,
      category: this.category,
    };
  }
}

export class ProductCatalog {
  private static instance: ProductCatalog;
  private products: LinkedList<Product> = new LinkedList<Product>();

  private constructor() {
    this.seedProducts();
  }

  public static getInstance(): ProductCatalog {
    if (!ProductCatalog.instance) {
      ProductCatalog.instance = new ProductCatalog();
    }
    return ProductCatalog.instance;
  }

  private seedProducts(): void {
    const seed: Array<[string, string, number, number, string]> = [
      ["Arroz Diana 5kg", "Arroz blanco premium bolsa 5kg", 18500, 150, "Granos"],
      ["Aceite Girasol 1L", "Aceite vegetal de girasol botella 1L", 12000, 80, "Aceites"],
      ["Azúcar Blanca 5kg", "Azúcar refinada bolsa 5kg", 22000, 100, "Dulces"],
      ["Frijol Bola Roja 1kg", "Frijol bola roja seleccionado", 8500, 200, "Granos"],
      ["Sal Marina 1kg", "Sal marina yodada bolsa 1kg", 3500, 300, "Condimentos"],
      ["Harina de Trigo 1kg", "Harina todo uso bolsa 1kg", 6000, 120, "Harinas"],
      ["Leche en Polvo 400g", "Leche entera en polvo lata 400g", 28000, 60, "Lácteos"],
      ["Café Molido 500g", "Café molido premium bolsa 500g", 35000, 75, "Bebidas"],
      ["Chocolate en Polvo 500g", "Cacao en polvo sin azúcar", 24000, 50, "Bebidas"],
      ["Lentejas 500g", "Lentejas seleccionadas bolsa 500g", 7200, 180, "Granos"],
      ["Pasta Espagueti 500g", "Pasta de sémola 500g", 5500, 250, "Pastas"],
      ["Atún en Agua 180g", "Atún en agua lata 180g", 9800, 400, "Conservas"],
      ["Mayonesa 500ml", "Mayonesa frasco 500ml", 15000, 90, "Condimentos"],
      ["Ketchup 400g", "Salsa de tomate frasco 400g", 12500, 110, "Condimentos"],
      ["Jabón de Tocador 125g", "Jabón antibacterial barra 125g", 4500, 500, "Aseo"],
    ];

    seed.forEach(([name, desc, price, stock, cat]) => {
      this.products.append(new Product(name, desc, price, stock, cat));
    });
  }

  public findById(id: string): Product | null {
    return this.products.find((p) => p.id === id);
  }

  public findByName(name: string): Product[] {
    const lower = name.toLowerCase();
    return this.products.filter((p) => p.name.toLowerCase().includes(lower));
  }

  public findByCategory(category: string): Product[] {
    return this.products.filter((p) => p.category === category);
  }

  public getAll(): Product[] {
    return this.products.toArray();
  }

  public getCategories(): string[] {
    const cats = new Set<string>();
    this.products.forEach((p) => cats.add(p.category));
    return Array.from(cats).sort();
  }

  public addProduct(product: Product): void {
    this.products.append(product);
  }

  public get count(): number {
    return this.products.size;
  }
}
