# DeliveryPro — Database ER Diagram

```mermaid
erDiagram
    Users ||--o{ UserRoles : has
    Roles ||--o{ UserRoles : assigned
    Users ||--o{ RefreshTokens : owns
    Users ||--o| Drivers : profile
    Users ||--o| Customers : profile
    Customers ||--o{ CustomerAddresses : has
    Customers ||--o{ Orders : places
    Orders ||--o{ OrderItems : contains
    Orders ||--o{ Packages : ships
    Orders ||--o{ Deliveries : fulfilled_by
    Deliveries ||--o{ DeliveryAssignments : assigned_via
    Drivers ||--o{ DeliveryAssignments : executes
    Vehicles ||--o{ DeliveryAssignments : used_in
    Deliveries ||--o{ DeliveryStops : visits
    Deliveries ||--o{ DeliveryEvents : logs
    Deliveries ||--o| ProofOfDeliveries : verified_by
    Drivers ||--o{ DriverLocations : streams
    Users ||--o{ Notifications : receives
```
