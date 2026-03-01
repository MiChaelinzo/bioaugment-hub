import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AugmentationIcon } from '@/components/AugmentationIcon'
import { CyberShopItem, AugmentationType } from '@/lib/types'
import { ShoppingCart, MagnifyingGlass, CurrencyCircleDollar, Star, Package } from '@phosphor-icons/react'
import { motion } from 'framer-motion'

interface CyberShopProps {
  items: CyberShopItem[]
  onPurchase: (item: CyberShopItem) => void
}

export function CyberShop({ items, onPurchase }: CyberShopProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<AugmentationType | 'all'>('all')
  const [sortBy, setSortBy] = useState<'price-asc' | 'price-desc' | 'rating' | 'popular'>('popular')

  const filteredItems = items
    .filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.description.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesCategory = selectedCategory === 'all' || item.type === selectedCategory
      return matchesSearch && matchesCategory
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'price-asc':
          return a.price - b.price
        case 'price-desc':
          return b.price - a.price
        case 'rating':
          return b.rating - a.rating
        case 'popular':
          return b.purchaseCount - a.purchaseCount
        default:
          return 0
      }
    })

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div className="flex-1 w-full md:w-auto">
          <div className="relative">
            <MagnifyingGlass size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search cybernetic augmentations..."
              className="pl-10 bg-card border-primary/30"
            />
          </div>
        </div>
        
        <div className="flex gap-3 w-full md:w-auto">
          <Select value={selectedCategory} onValueChange={(value) => setSelectedCategory(value as AugmentationType | 'all')}>
            <SelectTrigger className="w-full md:w-[180px] bg-card border-primary/30">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="combat">Combat</SelectItem>
              <SelectItem value="cybernetic">Cybernetic</SelectItem>
              <SelectItem value="neural">Neural</SelectItem>
              <SelectItem value="sensory">Sensory</SelectItem>
              <SelectItem value="physical">Physical</SelectItem>
              <SelectItem value="stealth">Stealth</SelectItem>
              <SelectItem value="social">Social</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={(value) => setSortBy(value as typeof sortBy)}>
            <SelectTrigger className="w-full md:w-[160px] bg-card border-primary/30">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="popular">Most Popular</SelectItem>
              <SelectItem value="rating">Highest Rated</SelectItem>
              <SelectItem value="price-asc">Price: Low to High</SelectItem>
              <SelectItem value="price-desc">Price: High to Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="text-center py-16 px-6">
          <Package size={64} className="mx-auto text-muted-foreground mb-4" weight="duotone" />
          <h3 className="text-xl font-semibold text-foreground mb-2">No items found</h3>
          <p className="text-muted-foreground">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item, index) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className="relative p-6 bg-card border-border hover:border-primary/50 transition-all duration-300 overflow-hidden group h-full flex flex-col">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -translate-y-16 translate-x-16 group-hover:bg-accent/10 transition-colors duration-500" />
                
                <div className="relative z-10 flex-1 flex flex-col">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-lg bg-primary/10 text-primary group-hover:glow-effect transition-all duration-300">
                        <AugmentationIcon type={item.type} size={32} />
                      </div>
                      <div>
                        <Badge variant="outline" className="capitalize text-xs border-primary/30 text-primary mb-1">
                          {item.type}
                        </Badge>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Star size={14} weight="fill" className="text-accent" />
                          <span className="font-medium text-accent">{item.rating}</span>
                          <span>({item.purchaseCount})</span>
                        </div>
                      </div>
                    </div>
                    
                    {item.inStock ? (
                      <Badge className="bg-accent/20 text-accent border-accent/30">In Stock</Badge>
                    ) : (
                      <Badge variant="outline" className="border-destructive/30 text-destructive">Out of Stock</Badge>
                    )}
                  </div>

                  <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors mb-2">
                    {item.name}
                  </h3>
                  
                  <p className="text-sm text-foreground/70 mb-4 line-clamp-3 flex-1">
                    {item.description}
                  </p>

                  <div className="space-y-3 mb-4">
                    <div>
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                        Specifications
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {item.specs.slice(0, 3).map((spec, i) => (
                          <Badge key={i} variant="secondary" className="text-xs bg-secondary/50">
                            {spec}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                        Installation
                      </h4>
                      <div className="flex items-center gap-2 text-xs">
                        <Badge variant="outline" className="border-primary/30">
                          {item.installationTime}
                        </Badge>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-muted-foreground capitalize">{item.riskLevel} Risk</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-border">
                    <div className="flex items-center gap-1">
                      <CurrencyCircleDollar size={24} className="text-accent" weight="bold" />
                      <span className="text-2xl font-bold text-foreground font-mono">
                        {item.price.toLocaleString()}
                      </span>
                      <span className="text-sm text-muted-foreground">ℯ</span>
                    </div>
                    
                    <Button
                      onClick={() => onPurchase(item)}
                      disabled={!item.inStock}
                      className="bg-primary hover:bg-primary/90 glow-effect disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ShoppingCart size={18} weight="bold" className="mr-2" />
                      Purchase
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
