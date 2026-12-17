export interface ProductType {
  id: number;
  name: string;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  typeId: number;
  typeName: string;
}

export interface CreateProductRequest {
  name: string;
  price: number;
  typeId: number;
}

export interface CreateProductTypeRequest {
  name: string;
}

export interface UpdateProductTypeRequest {
  name: string;
}

export interface UpdateProductRequest {
  name: string;
  price: number;
  typeId: number;
}
