interface ErrorContext {
  resource: string;
  conflictingFieldName: string;
  conflictingFieldValue: string;
}

export class ResourceAlreadyExistsError extends Error implements ErrorContext {
  resource: string;
  conflictingFieldName: string;
  conflictingFieldValue: string;

  constructor(input: ErrorContext) {
    super(`The ${input.resource} you are trying to create already exists.`);
    this.resource = input.resource;
    this.conflictingFieldName = input.conflictingFieldName;
    this.conflictingFieldValue = input.conflictingFieldValue;
  }
}
