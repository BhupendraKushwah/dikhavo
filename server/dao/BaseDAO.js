import Toasty from "../constants/toasty.constant.js";
class BaseDAO {
  constructor(collection) {
    if (!collection) {
      throw new Error(Toasty.DAO.COLLECTION_NOT_FOUND);
    }

    this.collection = collection;
  }

  // CREATE
  async create(data, options = {}) {
    const [document] = await this.collection.create([data], options);

    return document;
  }

  // BULK CREATE
  async bulkCreate(data, options = {}) {
    if (!Array.isArray(data) || data.length === 0) {
      return [];
    }

    return this.collection.insertMany(data, {
      ordered: true,
      ...options,
    });
  }

  // BULK WRITE
  async bulkWrite(operations, options = {}) {
    if (!Array.isArray(operations) || operations.length === 0) {
      return null;
    }

    return this.collection.bulkWrite(operations, {
      ordered: true,
      ...options,
    });
  }

  // FIND BY ID
  async findById(id, options = {}) {
    return this.collection.findById(id, options);
  }

  // FIND ONE
  async findOne(filter = {}, options = {}) {
    const { sort, select, populate, lean = true, ...queryOptions } = options;

    let query = this.collection.findOne(filter, select, queryOptions);

    if (sort) query = query.sort(sort);
    if (populate) query = query.populate(populate);
    if (lean) query = query.lean();

    return query.exec();
  }

  // FIND MANY
  async findAll(filter = {}, options = {}) {
    const { sort, select, populate, lean = true, ...queryOptions } = options;

    let query = this.collection.find(filter, select, queryOptions);

    if (sort) query = query.sort(sort);
    if (populate) query = query.populate(populate);
    if (lean) query = query.lean();

    return query.exec();
  }

  // UPDATE BY ID
  async updateById(id, data, options = {}) {
    return this.collection.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
      ...options,
    });
  }

  // UPDATE ONE
  async updateOne(filter, data, options = {}) {
    return this.collection.updateOne(filter, data, {
      runValidators: true,
      ...options,
    });
  }

  // UPDATE MANY
  async updateMany(filter, data, options = {}) {
    return this.collection.updateMany(filter, data, {
      runValidators: true,
      ...options,
    });
  }

  // DELETE BY ID
  async deleteById(id, options = {}) {
    return this.collection.findByIdAndDelete(id, options);
  }

  // DELETE ONE
  async deleteOne(filter, options = {}) {
    return this.collection.deleteOne(filter, options);
  }

  // DELETE MANY
  async deleteMany(filter, options = {}) {
    return this.collection.deleteMany(filter, options);
  }

  // COUNT
  async count(filter = {}, options = {}) {
    return this.collection.countDocuments(filter, options);
  }

  // EXISTS
  async exists(filter = {}, options = {}) {
    return this.collection.exists(filter, options);
  }

  // PAGINATION
  async paginate({
    filter = {},
    page = 1,
    limit = 10,
    sort = { createdAt: -1 },
    select,
    populate,
    session,
  } = {}) {
    page = Math.max(1, Number(page) || 1);
    limit = Math.min(100, Math.max(1, Number(limit) || 10));

    const skip = (page - 1) * limit;

    const queryOptions = {};

    if (select) queryOptions.select = select;
    if (populate) queryOptions.populate = populate;
    if (session) queryOptions.session = session;

    const [data, total] = await Promise.all([
      this.collection
        .find(filter, queryOptions)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),

      this.collection.countDocuments(filter).session(session || null),
    ]);

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1,
      },
    };
  }

  // AGGREGATION
  async aggregate(pipeline = [], options = {}) {
    return this.collection.aggregate(pipeline, options).exec();
  }

  // FIND OR CREATE
  async findOrCreate(filter, data, options = {}) {
    return this.collection.findOneAndUpdate(
      filter,
      { $setOnInsert: data },
      {
        upsert: true,
        new: true,
        runValidators: true,
        ...options,
      },
    );
  }

  async findOneAndUpdate(filter, update, options = {}) {
    return this.collection.findOneAndUpdate(filter, update, {
      new: true,
      runValidators: true,
      ...options,
    });
  }
}

export default BaseDAO;
