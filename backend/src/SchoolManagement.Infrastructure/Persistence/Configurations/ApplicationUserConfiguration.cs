using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Infrastructure.Identity;

namespace SchoolManagement.Infrastructure.Persistence.Configurations;

public sealed class ApplicationUserConfiguration : IEntityTypeConfiguration<ApplicationUser>
{
    public void Configure(EntityTypeBuilder<ApplicationUser> builder)
    {
        // Override Identity's global username uniqueness without changing its key.
        builder.HasIndex(x => x.NormalizedUserName).HasDatabaseName("UserNameIndex").IsUnique(false);
        builder.HasIndex(x => new { x.SchoolId, x.NormalizedUserName }).IsUnique();
        builder.Property(x => x.SchoolId).IsRequired();
        builder.Property(x => x.UserName).IsRequired();
        builder.Property(x => x.NormalizedUserName).IsRequired();
        builder.Property(x => x.IsActive).HasDefaultValue(true);
        builder.Property(x => x.MustChangePassword).HasDefaultValue(true);
        builder.Property(x => x.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.HasIndex(x => x.TeacherId).IsUnique();
        builder.HasIndex(x => x.StudentId).IsUnique();
        builder.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.Teacher).WithOne().HasForeignKey<ApplicationUser>(x => x.TeacherId).OnDelete(DeleteBehavior.SetNull);
        builder.HasOne(x => x.Student).WithOne().HasForeignKey<ApplicationUser>(x => x.StudentId).OnDelete(DeleteBehavior.SetNull);
    }
}
