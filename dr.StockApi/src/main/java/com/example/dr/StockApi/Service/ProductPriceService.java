/*Public formula class, in this class some formulas have been added to help the user in their sales prices */

package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Entity.Product;
import com.example.dr.StockApi.Repository.ProductRepository;
import org.springframework.stereotype.Service;

@Service
public class ProductPriceService {

    private ProductRepository productRepository;

    double suggestedPrice(Product product){

        return product.getPrice() /(1- (0.40));
    }

    int averageTotalSales(Integer sold, Integer cant){

        return  (sold/cant) * 100;
    }

    int dailySalesAverage(Integer sold, Integer cant, Integer days){

        return averageTotalSales(sold, cant) / days;
    }

    double estimatedSales(Integer sold, Integer cant, Integer days, Integer monthDays,  double factor){
        return dailySalesAverage(sold, cant, days) * monthDays * factor;
    }
}
