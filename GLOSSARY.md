# Restaurant Ordering

This context describes the restaurant's food offerings, the sections and prices used to present them, and the orders customers place from that menu.

## Language

**Menu**:
The complete set of food and drink offerings of a restaurant.

**Menu Category**:
A named section of a **Menu** that groups **Menu Items**, such as Appetizers.

**Menu Category Note**:
An instruction associated with a **Menu Category** that applies to its **Menu Items**.

**Menu Item**:
A dish or drink offered within a **Menu Category**.

**Hot & Spicy Mark**:
A mark on a **Menu Item** indicating that it is hot and spicy.

**Menu Item Price**:
A price listing for a **Menu Item**, optionally distinguished by serving size or preparation. A listing may have a numeric amount or be marked as seasonal.
_Avoid_: Price option

**Seasonal Price**:
A **Menu Item Price** whose amount is determined by seasonal availability.

**Restaurant Title**:
The wordmark on customer ordering pages. English shows **WAH SING**. Traditional Chinese shows **華新**. Simplified Chinese shows **华新**.

**Display Language**:
The language used to present customer ordering pages. English is the default. Traditional Chinese and Simplified Chinese are also available.
_Avoid_: Locale, i18n, Mandarin, Spanish

**Order**:
A submitted set of **Menu Items** from one checkout, saved for staff to fulfill.

**Order Number**:
The public number shown with an **Order**. Numbering starts at 143.

**Customer Name**:
The name entered at checkout and shown with the **Order** on the staff dashboard.

**Payment Status**:
Whether an **Order** is unpaid or paid. A new **Order** starts unpaid.

**Readiness Status**:
Whether an **Order** is not ready or ready. A new **Order** starts not ready.

**Active Order**:
An **Order** that staff have not moved to Past.

**Past Order**:
An **Order** that staff marked completed and moved out of Active.
