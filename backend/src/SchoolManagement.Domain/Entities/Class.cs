using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class Class
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string CampusId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int Level { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<Section> Sections { get; private set; } = new List<Section>();
    public ICollection<Subject> Subjects { get; private set; } = new List<Subject>();
    public ICollection<FeeHead> FeeHeads { get; private set; } = new List<FeeHead>();
    public Campus Campus { get; set; } = null!;
}
