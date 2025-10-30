export abstract class BaseValueObject<TProps extends Record<string, unknown>> {
  public readonly props: TProps

  protected constructor(props: TProps) {
    this.props = Object.freeze({ ...props }) as TProps
  }
}


