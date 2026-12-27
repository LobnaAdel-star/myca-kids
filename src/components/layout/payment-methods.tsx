import Image from 'next/image';

export function PaymentMethods() {
  return (
    <Image
      src="/figma/header-footer/payments.png"
      alt="طرق الدفع المتاحة: ويسترن يونيون، حوالة بنكية، باي بال، تابي، فيزا، ماستركارد"
      width={882}
      height={72}
      className="h-6 w-auto"
    />
  );
}
