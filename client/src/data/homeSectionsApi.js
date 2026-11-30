import axios from "axios";
import { mapApiProduct, normalizeProduct } from "./productsData";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1",
});

const FIELDS = "name,slug,sku,price,discountPrice,unit,stock,category,brand,images,variants,isFeatured,isBestSeller,isTodaysDeal,ratings";

const fetchLightProducts = async (params) => {
  const { data } = await api.get("/products", { params: { fields: FIELDS, ...params } });
  const rawList = data?.data ?? [];
  return rawList.map((p, i) => normalizeProduct(mapApiProduct(p), `product-${i + 1}`));
};

export const fetchFeaturedProducts = () => fetchLightProducts({ isFeatured: true, limit: 8 });
export const fetchBestSellers = () => fetchLightProducts({ isBestSeller: true, limit: 5 });
export const fetchTodaysDeals = () => fetchLightProducts({ isTodaysDeal: true, limit: 6 });
export const fetchProductsByCategory = (categoryId, limit = 200) =>
  fetchLightProducts({ category: categoryId, limit });

// Header search-box suggestions — a handful of matches with only the fields
// the dropdown shows, so typing never pulls the full catalog.
// stock and variants are needed for the in-stock flag to be computed correctly.
const SUGGESTION_FIELDS = "name,slug,price,discountPrice,images,category,brand,stock,variants";
export const fetchSearchSuggestions = async (term) => {
  const { data } = await api.get("/products", { params: { search: term, limit: 6, fields: SUGGESTION_FIELDS } });
  const rawList = data?.data ?? [];
  return rawList.map((p, i) => normalizeProduct(mapApiProduct(p), `suggestion-${i + 1}`));
};
