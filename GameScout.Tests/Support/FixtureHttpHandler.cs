using System.Net;
using System.Text;

namespace GameScout.Tests.Support;

/// <summary>
/// Answers every HTTP request with a fixture file (or a fixed status) and records what was asked,
/// so the external clients can be tested without the network.
/// </summary>
public sealed class FixtureHttpHandler(HttpStatusCode status, string? body) : HttpMessageHandler
{
    public List<Uri> Requests { get; } = [];

    public static FixtureHttpHandler FromFile(string relativePath) =>
        new(HttpStatusCode.OK, File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Fixtures", relativePath)));

    public static FixtureHttpHandler WithStatus(HttpStatusCode status, string? body = null) => new(status, body);

    public HttpClient CreateClient(string baseAddress) => new(this) { BaseAddress = new Uri(baseAddress) };

    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        Requests.Add(request.RequestUri!);
        return Task.FromResult(new HttpResponseMessage(status)
        {
            Content = new StringContent(body ?? "", Encoding.UTF8, "application/json"),
        });
    }
}
