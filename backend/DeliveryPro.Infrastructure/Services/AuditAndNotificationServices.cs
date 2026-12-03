using DeliveryPro.Application.Common;
using DeliveryPro.Application.DTOs;
using DeliveryPro.Application.Interfaces;
using DeliveryPro.Domain.Entities;
using DeliveryPro.Domain.Exceptions;
using DeliveryPro.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DeliveryPro.Infrastructure.Services;

public class AuditService : IAuditService
{
    private readonly AppDbContext _db;

    public AuditService(AppDbContext db) => _db = db;

    public async Task LogAsync(
        Guid? userId,
        string action,
        string entityName,
        string? entityId = null,
        string? details = null,
        string? ipAddress = null,
        CancellationToken ct = default)
    {
        _db.AuditLogs.Add(new AuditLog
        {
            UserId = userId,
            Action = action,
            EntityName = entityName,
            EntityId = entityId,
            Details = details,
            IpAddress = ipAddress
        });
        await _db.SaveChangesAsync(ct);
    }

    public async Task<PagedResult<AuditLogDto>> GetLogsAsync(
        PaginationQuery query,
        string? action = null,
        string? entityName = null,
        CancellationToken ct = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var q = _db.AuditLogs.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(action))
        {
            var act = action.Trim();
            q = q.Where(l => l.Action.Contains(act));
        }

        if (!string.IsNullOrWhiteSpace(entityName))
        {
            var ent = entityName.Trim();
            q = q.Where(l => l.EntityName == ent);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var s = query.Search.Trim();
            q = q.Where(l => l.Action.Contains(s)
                             || l.EntityName.Contains(s)
                             || (l.Details != null && l.Details.Contains(s))
                             || (l.EntityId != null && l.EntityId.Contains(s)));
        }

        var total = await q.CountAsync(ct);
        var items = await q
            .OrderByDescending(l => l.CreatedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .GroupJoin(
                _db.Users.AsNoTracking(),
                log => log.UserId,
                user => (Guid?)user.Id,
                (log, users) => new { log, users })
            .SelectMany(
                x => x.users.DefaultIfEmpty(),
                (x, user) => new AuditLogDto
                {
                    Id = x.log.Id,
                    UserId = x.log.UserId,
                    UserEmail = user != null ? user.Email : null,
                    Action = x.log.Action,
                    EntityName = x.log.EntityName,
                    EntityId = x.log.EntityId,
                    Details = x.log.Details,
                    IpAddress = x.log.IpAddress,
                    CreatedAtUtc = x.log.CreatedAtUtc
                })
            .ToListAsync(ct);

        return new PagedResult<AuditLogDto>
        {
            Items = items,
            TotalCount = total,
            Page = page,
            PageSize = pageSize
        };
    }
}

public class NotificationService : INotificationService
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public NotificationService(AppDbContext db, ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<IReadOnlyList<NotificationDto>> GetMyNotificationsAsync(int limit = 25, CancellationToken ct = default)
    {
        var clamped = Math.Clamp(limit, 1, 100);
        return await _db.Notifications.AsNoTracking()
            .Where(n => n.UserId == _currentUser.UserId)
            .OrderByDescending(n => n.CreatedAtUtc)
            .Take(clamped)
            .Select(n => new NotificationDto
            {
                Id = n.Id,
                Title = n.Title,
                Message = n.Message,
                Type = n.Type,
                IsRead = n.IsRead,
                RelatedDeliveryId = n.RelatedDeliveryId,
                CreatedAtUtc = n.CreatedAtUtc
            })
            .ToListAsync(ct);
    }

    public async Task MarkAsReadAsync(Guid notificationId, CancellationToken ct = default)
    {
        var notification = await _db.Notifications
            .FirstOrDefaultAsync(n => n.Id == notificationId && n.UserId == _currentUser.UserId, ct)
            ?? throw new DomainException("Notification not found.", 404);

        if (!notification.IsRead)
        {
            notification.IsRead = true;
            notification.UpdatedAtUtc = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
        }
    }

    public async Task MarkAllAsReadAsync(CancellationToken ct = default)
    {
        var unread = await _db.Notifications
            .Where(n => n.UserId == _currentUser.UserId && !n.IsRead)
            .ToListAsync(ct);

        if (unread.Count == 0) return;

        var now = DateTime.UtcNow;
        foreach (var n in unread)
        {
            n.IsRead = true;
            n.UpdatedAtUtc = now;
        }
        await _db.SaveChangesAsync(ct);
    }
}
