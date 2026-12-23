import { randomUUID } from "node:crypto";

interface EntityProperties {
  id: string;
}

interface CreateEntityProperties<
  Properties extends Record<keyof Properties, unknown>,
> {
  id?: EntityProperties["id"];
  properties: Properties;
}

/** Entity state is cloneable snapshot data; behavior belongs on the entity. */
export abstract class Entity<
  Properties extends Record<keyof Properties, unknown>,
> {
  public readonly id: EntityProperties["id"];
  protected readonly _properties: Properties;

  constructor({ id, properties }: CreateEntityProperties<Properties>) {
    this.id = id ?? randomUUID();
    this._properties = structuredClone(properties);
  }

  static fromSnapshot<
    Snapshot extends Record<keyof Snapshot, unknown> & EntityProperties,
    ConcreteEntity extends Entity<object>,
  >(
    this: new (
      input: CreateEntityProperties<Omit<Snapshot, "id">>,
    ) => ConcreteEntity,
    snapshot: Snapshot,
  ): ConcreteEntity {
    const { id, ...properties } = snapshot;
    return new this({ id, properties });
  }

  get properties() {
    return Object.freeze({
      ...structuredClone(this._properties),
      id: this.id,
    });
  }

  snapshot() {
    const snapshot = { ...structuredClone(this._properties), id: this.id };
    return snapshot;
  }
}
