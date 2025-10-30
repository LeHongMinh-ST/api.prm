export abstract class BaseEntity<IdType = string> {
  public readonly id: IdType

  protected constructor(id: IdType) {
    this.id = id
  }
}


