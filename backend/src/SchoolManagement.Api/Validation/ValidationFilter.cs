using FluentValidation;
using Microsoft.AspNetCore.Mvc.Filters;

namespace SchoolManagement.Api.Validation;

public sealed class ValidationFilter(IServiceProvider services) : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var errors = new Dictionary<string, List<string>>();
        foreach (var argument in context.ActionArguments.Values.Where(x => x is not null))
        {
            var validatorType = typeof(IValidator<>).MakeGenericType(argument!.GetType());
            if (services.GetService(validatorType) is not IValidator validator) continue;
            var result = await validator.ValidateAsync(new ValidationContext<object>(argument), context.HttpContext.RequestAborted);
            foreach (var error in result.Errors)
            {
                var key = string.Join('.', error.PropertyName.Split('.').Select(System.Text.Json.JsonNamingPolicy.CamelCase.ConvertName));
                if (!errors.TryGetValue(key, out var messages)) errors[key] = messages = [];
                messages.Add(error.ErrorMessage);
            }
        }
        if (errors.Count > 0) throw new SchoolManagement.Domain.Exceptions.ValidationException("Request validation failed.", errors.ToDictionary(x => x.Key, x => x.Value.Distinct().ToArray()));
        await next();
    }
}
