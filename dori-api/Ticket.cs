enum TicketStatus { Waiting, Serving, Done, Skipped, Left }

class Ticket
{
    public Guid Id { get; set; }
    public DateOnly Day { get; set; }
    public required string ServiceLetter { get; set; }
    public Service? Service { get; set; }
    public int Count { get; set; }
    public string? CustomerName { get; set; }
    public TicketStatus Status { get; set; }
    public DateTime TakenAt { get; set; }
    public DateTime? CalledAt { get; set; }
    public DateTime? RecalledAt { get; set; }
    public DateTime? DoneAt { get; set; }
    public int? Counter { get; set; }

    public string Number => ServiceLetter + Count;
}
