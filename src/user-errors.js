// Only validation errors explicitly marked as safe can be shown to clients.
export class UserInputError extends Error { constructor(message){super(message);this.name='UserInputError'} }
