export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getSearchTerm = (queryString) => (queryString.search || queryString.keyword || '').trim();

// Same page/limit rules as ApiFeatures.paginate(), for callers that page
// through an already-sorted list themselves.
export const getPagination = (queryString) => {
  const page = Math.max(parseInt(queryString.page, 10) || 1, 1);
  // Ceiling raised from 100: the storefront fetches the full ~700-product
  // catalog in as few round trips as possible (fewer requests means fewer
  // chances of hitting a cold Vercel serverless instance). Revisit this
  // number if the catalog grows enough that a single page gets heavy.
  const limit = Math.min(parseInt(queryString.limit, 10) || 20, 1000);
  return { page, limit, skip: (page - 1) * limit };
};

// Helper for building filtering, sorting, field-selection and pagination on top of a Mongoose Query.
export class ApiFeatures {
  constructor(query, queryString) {
    this.query = query;
    this.queryString = queryString;
  }

  filter() {
    const queryObj = { ...this.queryString };
    const excludedFields = ['page', 'sort', 'limit', 'fields', 'search', 'keyword'];
    excludedFields.forEach((field) => delete queryObj[field]);

    let queryStr = JSON.stringify(queryObj);
    queryStr = queryStr.replace(/\b(gte|gt|lte|lt|ne|in)\b/g, (match) => `$${match}`);

    this.query = this.query.find(JSON.parse(queryStr));
    return this;
  }

  search(fields = []) {
    const term = getSearchTerm(this.queryString);
    if (term && fields.length) {
      const regex = new RegExp(escapeRegex(term), 'i');
      // Wrapped in $and: chaining a bare $or onto a query that already has
      // one (e.g. the category filter) would merge them into a single $or.
      this.query = this.query.find({ $and: [{ $or: fields.map((field) => ({ [field]: regex })) }] });
    }
    return this;
  }

  sort() {
    if (this.queryString.sort) {
      const sortBy = this.queryString.sort.split(',').join(' ');
      this.query = this.query.sort(sortBy);
    } else {
      this.query = this.query.sort('-createdAt');
    }
    return this;
  }

  limitFields() {
    if (this.queryString.fields) {
      const fields = this.queryString.fields.split(',').join(' ');
      this.query = this.query.select(fields);
    } else {
      this.query = this.query.select('-__v');
    }
    return this;
  }

  paginate() {
    const { page, limit, skip } = getPagination(this.queryString);

    this.query = this.query.skip(skip).limit(limit);
    this.pagination = { page, limit };
    return this;
  }
}

export const buildPaginationMeta = ({ page, limit, total }) => ({
  page,
  limit,
  total,
  totalPages: Math.max(Math.ceil(total / limit), 1),
});

export default ApiFeatures;
