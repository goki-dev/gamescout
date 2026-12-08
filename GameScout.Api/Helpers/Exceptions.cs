namespace GameScout.Api.Helpers;

/// <summary>The requested resource doesn't exist. Mapped to 404.</summary>
public class NotFoundException(string message) : Exception(message);

/// <summary>The request conflicts with current state, e.g. adding a game twice. Mapped to 409.</summary>
public class ConflictException(string message) : Exception(message);

/// <summary>The request is invalid in a way model validation can't catch. Mapped to 400.</summary>
public class BadRequestException(string message) : Exception(message);

/// <summary>Steam or another upstream service failed. Mapped to 502.</summary>
public class ExternalServiceException(string message, Exception? inner = null) : Exception(message, inner);
