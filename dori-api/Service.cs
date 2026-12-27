using System.ComponentModel.DataAnnotations;

class Service
{
    [Key]
    public required string Letter { get; set; }
    public required string Name { get; set; }
    public int Minutes { get; set; }
}
