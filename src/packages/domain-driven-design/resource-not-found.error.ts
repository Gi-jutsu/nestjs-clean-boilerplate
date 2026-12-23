interface ErrorContext {
  resource: string;
  searchedByFieldName: string;
  searchedByValue: string;
}

export class ResourceNotFoundError extends Error implements ErrorContext {
  resource: string;
  searchedByFieldName: string;
  searchedByValue: string;

  constructor(input: ErrorContext) {
    super(`The ${input.resource} you are trying to access does not exist.`);
    this.resource = input.resource;
    this.searchedByFieldName = input.searchedByFieldName;
    this.searchedByValue = input.searchedByValue;
  }
}
