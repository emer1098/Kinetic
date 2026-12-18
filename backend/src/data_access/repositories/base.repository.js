export class BaseRepository {
  constructor(model) {
    this.model = model
  }

  async findAll(filter = {}, limit = 50, skip = 0) {
    return this.model.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean()
  }

  async findById(id) {
    return this.model.findById(id).lean()
  }

  async findByIds(ids = []) {
    if (!ids.length) return []
    return this.model.find({ _id: { $in: ids } }).lean()
  }

  async findOne(filter) {
    return this.model.findOne(filter).lean()
  }

  async create(item) {
    const created = await this.model.create(item)
    return created.toObject()
  }

  async update(id, item) {
    return this.model.findByIdAndUpdate(id, item, { returnDocument: 'after', runValidators: true }).lean()
  }

  async delete(id) {
    const result = await this.model.findByIdAndDelete(id)
    return !!result
  }

  async count(filter = {}) {
    return this.model.countDocuments(filter)
  }
}
