using DeliveryPro.Application.Common;
using DeliveryPro.Application.DTOs;
using DeliveryPro.Application.Interfaces;
using DeliveryPro.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DeliveryPro.API.Controllers;

[ApiController]
[Route("api/v1/orders")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orderService;

    public OrdersController(IOrderService orderService) => _orderService = orderService;

    [HttpGet]
    public async Task<ActionResult<PagedResult<OrderDto>>> GetOrders([FromQuery] PaginationQuery query, [FromQuery] OrderStatus? status, CancellationToken ct)
        => Ok(await _orderService.GetOrdersAsync(query, status, ct));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<OrderDto>> GetOrder(Guid id, CancellationToken ct)
        => Ok(await _orderService.GetOrderByIdAsync(id, ct));

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,Admin,Dispatcher,Customer")]
    public async Task<ActionResult<OrderDto>> CreateOrder([FromBody] CreateOrderRequest request, CancellationToken ct)
    {
        var created = await _orderService.CreateOrderAsync(request, ct);
        return CreatedAtAction(nameof(GetOrder), new { id = created.Id }, created);
    }

    [HttpPatch("{id:guid}/status")]
    [Authorize(Roles = "SuperAdmin,Admin,Dispatcher")]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] OrderStatus status, CancellationToken ct)
    {
        await _orderService.UpdateOrderStatusAsync(id, status, ct);
        return NoContent();
    }
}
