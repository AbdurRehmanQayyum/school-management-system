using SchoolManagement.Application.DTOs.Fees;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Entities.Fees;
using FeeHead = SchoolManagement.Domain.Entities.Fees.FeeHead;
using Payment = SchoolManagement.Domain.Entities.Fees.Payment;

namespace SchoolManagement.Infrastructure.Fees;

internal static class FeeMapping
{
    internal static FeeStudentDto Student(Student student) => new(student.Id, student.AdmissionNo, student.Name, student.FatherName, student.Section.ClassId, student.Section.Class.Name, student.SectionId, student.Section.Name);
    internal static FeeHeadDto Head(FeeHead head) => new(head.Id, head.Name, head.Code, head.ClassId, head.Amount, head.Frequency, head.IsActive, head.CreatedAt, head.UpdatedAt);
    internal static BillDto Bill(FeeBill bill) => new(bill.Id, bill.BillNo, Student(bill.Student), bill.Frequency, bill.Year, bill.Month, bill.DueDate, bill.Status, bill.GrossAmount, bill.DiscountAmount, bill.NetAmount, bill.PaidAmount, bill.CreatedAt, bill.UpdatedAt);
    internal static BillDetailDto Detail(FeeBill bill) => new(Bill(bill), bill.Items.Select(item => new BillItemDto(item.Id, item.FeeHeadId, item.HeadName, item.HeadCode, item.Amount, item.DiscountAmount, item.NetAmount)).ToList(), bill.Allocations.Select(allocation => new BillAllocationDto(allocation.PaymentId, allocation.Payment.ReceiptNo, allocation.Amount, allocation.Payment.PaidAt, allocation.Payment.Method)).ToList());
    internal static PaymentDto Payment(Payment payment) => new(payment.Id, payment.ReceiptNo, Student(payment.Student), payment.Amount, payment.Method, payment.PaidAt, payment.ReceivedByUserId, payment.Note, payment.CreatedAt, payment.UpdatedAt, payment.Allocations.Select(allocation => new PaymentAllocationDto(allocation.BillId, allocation.Bill.BillNo, allocation.Amount)).ToList());
}
