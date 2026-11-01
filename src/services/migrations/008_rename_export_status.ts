import { databaseService } from "../databaseService";

/**
 * Migration to rename "Export" order status to "Menunggu Pembayaran"
 */
export async function executeRenameExportStatusMigration() {
  console.log('Running migration: Rename Export status to Menunggu Pembayaran');
  
  try {
    const db = databaseService;
    await db.initialize();

    // Check if "Export" exists
    const statuses = await db.query('order_statuses', {
      where: { name: 'Export' }
    });

    if (statuses && statuses.length > 0) {
      console.log('Found "Export" status. Renaming to "Menunggu Pembayaran"...');
      
      const statusId = (statuses[0] as any).id;
      
      // Update the name using the ID
      await db.update('order_statuses', statusId.toString(), { 
        name: 'Menunggu Pembayaran' 
      });
    } else {
      console.log('"Export" status not found or already renamed.');
    }
  } catch (error) {
    console.error('Error in executeRenameExportStatusMigration:', error);
  }
}
